import type { Express, Request, Response } from "express";
import { COOKIE_NAME } from "@shared/const";
import { getWorkspace, saveWorkspace } from "../db";
import type { WorkspaceData } from "../../drizzle/schema";
import { getSessionCookieOptions } from "./cookies";
import { ENV } from "./env";
import { sdk } from "./sdk";

/**
 * BeeSales workspace API.
 *
 * Identity comes from the Manus OAuth session (`webdev_app_session` JWT,
 * verified by `sdk.authenticateRequest` — HS256 + project binding + expiry,
 * with first-time user sync via GetUserInfoWithJwt). BeeSales deliberately
 * does not implement its own password system: the platform provides
 * Google / Microsoft / GitHub / Manus sign-in, and Preview auto-login uses
 * the same cookie. This file only scopes CRM data to the signed-in user.
 *
 * Security posture:
 * - Auth: server-validated platform JWT; never trust client-supplied identity.
 * - Cookies: HttpOnly, Secure, SameSite=None (survives the cross-site
 *   Preview iframe), Path=/ — set by the OAuth flow in ./oauth + ./cookies.
 * - Mutations: origin-checked (see requireSameOrigin) so a cross-site page
 *   cannot drive a write with the victim's cookie.
 * - Bodies: global 256 KB JSON cap in ./index.ts; workspace payloads are
 *   shape-validated and rate-limited per user below.
 */

const MAX_BODY = 64 * 1024; // 64 KB JSON cap for workspace payloads (enforced by byte length below)

function validWorkspaceData(v: unknown): v is WorkspaceData {
  if (!v || typeof v !== "object") return false;
  const d = v as Record<string, unknown>;
  return Array.isArray(d.contacts) && Array.isArray(d.deals) && Array.isArray(d.tasks) && Array.isArray(d.activity)
    && !!d.settings && typeof d.settings === "object";
}

/* In-process rate limiter: N writes per window per user. */
const buckets = new Map<string, { count: number; resetAt: number }>();
function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) { buckets.set(key, { count: 1, resetAt: now + windowMs }); return false; }
  b.count += 1;
  return b.count > limit;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
}, 60_000).unref?.();

/**
 * Origin check for state-changing requests. The browser always sends Origin
 * on cross-site POST/PUT; same-site fetches from our own origin match the
 * forwarded host. Requests with no Origin (curl, health probes) are allowed
 * here because they carry no ambient browser cookie authority in practice —
 * the session JWT is still required and verified server-side.
 */
function requireSameOrigin(req: Request, res: Response): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  let originHost = "";
  try { originHost = new URL(origin).host; } catch { originHost = ""; }
  const forwardedHost = String(req.headers["x-forwarded-host"] ?? "").split(",")[0].trim();
  const host = forwardedHost || String(req.headers.host ?? "");
  if (originHost && host && originHost !== host) {
    res.status(403).json({ error: "Cross-origin request rejected." });
    return false;
  }
  return true;
}

async function currentUser(req: Request) {
  try {
    return await sdk.authenticateRequest(req);
  } catch {
    return null;
  }
}


/* ---------------- Optional Supabase mirror ----------------
   MySQL (managed) remains the primary store. When SUPABASE_URL +
   SUPABASE_SERVICE_ROLE_KEY are set, saves are mirrored to
   public.beesales_workspaces and a workspace missing from MySQL can be
   restored from Supabase. Sync failures never break the primary flow:
   they are logged with a safe error code only. The service-role key is
   server-only and RLS denies anon/authenticated direct access. */
function supabaseConfigured(): boolean {
  return Boolean(ENV.supabaseUrl && ENV.supabaseServiceRoleKey);
}

async function getSupabaseWorkspace(userId: number): Promise<WorkspaceData | null> {
  if (!supabaseConfigured()) return null;
  const res = await fetch(
    `${ENV.supabaseUrl}/rest/v1/beesales_workspaces?user_id=eq.${encodeURIComponent(userId)}&select=data&limit=1`,
    { headers: { apikey: ENV.supabaseServiceRoleKey, Authorization: `Bearer ${ENV.supabaseServiceRoleKey}` } },
  );
  if (!res.ok) throw new Error(`supabase read ${res.status}`);
  const rows = (await res.json()) as { data?: WorkspaceData }[];
  const data = rows[0]?.data;
  return data && validWorkspaceData(data) ? data : null;
}

async function saveSupabaseWorkspace(userId: number, data: WorkspaceData): Promise<void> {
  if (!supabaseConfigured()) return;
  const res = await fetch(`${ENV.supabaseUrl}/rest/v1/beesales_workspaces?on_conflict=user_id`, {
    method: "POST",
    headers: {
      apikey: ENV.supabaseServiceRoleKey,
      Authorization: `Bearer ${ENV.supabaseServiceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({ user_id: userId, data }),
  });
  if (!res.ok) throw new Error(`supabase write ${res.status}`);
}

function mirrorToSupabase(userId: number, data: WorkspaceData): void {
  if (!supabaseConfigured()) return;
  void saveSupabaseWorkspace(userId, data).catch((e) => {
    console.error(`[BeeSales] Supabase mirror failed (${e instanceof Error ? e.message : "unknown"})`);
  });
}

export function registerBeeSalesAuthRoutes(app: Express) {
  /* Retired: BeeSales no longer accepts passwords. These paths return a
     clear 404 instead of falling through to the SPA HTML. */
  const gone = (_req: Request, res: Response) =>
    res.status(404).json({ error: "Password sign-in was retired. Use Continue with Google, Microsoft, GitHub or Manus." });
  app.post("/api/auth/signup", gone);
  app.post("/api/auth/signin", gone);

  /* ---------------- Current account (Manus OAuth session) ---------------- */
  app.get("/api/auth/me", async (req: Request, res: Response) => {
    const user = await currentUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in" });
    return res.json({
      user: {
        id: user.id,
        name: user.name ?? "",
        email: user.email ?? "",
        role: user.role,
      },
    });
  });

  /* ---------------- Sign out (clears the platform session cookie) ---------------- */
  app.post("/api/auth/signout", async (req: Request, res: Response) => {
    if (!requireSameOrigin(req, res)) return;
    res.clearCookie(COOKIE_NAME, { ...getSessionCookieOptions(req), maxAge: -1 });
    return res.json({ ok: true });
  });

  /* ---------------- Workspace (per-user CRM data) ---------------- */
  app.get("/api/workspace", async (req: Request, res: Response) => {
    const user = await currentUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in" });
    let data = await getWorkspace(user.id);
    if (!data) {
      // Restore path (e.g. Vercel + Supabase only): fall back to the mirror.
      try { data = await getSupabaseWorkspace(user.id); } catch { data = null; }
    }
    return res.json({ data }); // null = first sign-in, client starts a clean workspace
  });

  app.put("/api/workspace", async (req: Request, res: Response) => {
    try {
      if (!requireSameOrigin(req, res)) return;
      const user = await currentUser(req);
      if (!user) return res.status(401).json({ error: "Not signed in" });
      if (rateLimited(`ws:${user.id}`, 120, 60_000)) return res.status(429).json({ error: "Saving too fast — hold on a moment." });
      const body = ((req.body ?? {}) as { data?: unknown });
      // Enforce the 64 KB payload cap on the serialized workspace itself.
      if (body.data !== undefined && JSON.stringify(body.data).length > MAX_BODY) {
        return res.status(413).json({ error: "Workspace payload too large." });
      }
      if (!validWorkspaceData(body.data)) return res.status(400).json({ error: "Invalid workspace data." });
      try {
        await saveWorkspace(user.id, body.data);
      } catch (dbError) {
        // Primary store unavailable (e.g. serverless without DATABASE_URL):
        // Supabase becomes the save target instead of failing the user.
        if (!supabaseConfigured()) throw dbError;
        await saveSupabaseWorkspace(user.id, body.data);
        return res.json({ ok: true, stored: "supabase" });
      }
      mirrorToSupabase(user.id, body.data);
      return res.json({ ok: true });
    } catch {
      console.error("[BeeSales] workspace save failed");
      return res.status(500).json({ error: "Could not save your workspace." });
    }
  });
}
