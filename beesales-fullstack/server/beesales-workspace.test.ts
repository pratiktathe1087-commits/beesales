import express from "express";
import type { AddressInfo } from "net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COOKIE_NAME } from "../shared/const";
import { registerBeeSalesAuthRoutes } from "./_core/beesales-auth";
import * as db from "./db";

// --- DB layer: isolated, never touches the shared managed database ---
vi.mock("./db", () => ({
  getWorkspace: vi.fn(),
  saveWorkspace: vi.fn(),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
}));

// --- Session: a "good" cookie means signed in as user 42 ---
const authState = vi.hoisted(() => ({ user: null as null | { id: number; name: string; email: string; role: string } }));
vi.mock("./_core/sdk", () => ({
  sdk: {
    authenticateRequest: vi.fn(async (req: { headers: Record<string, string | undefined> }) =>
      (req.headers.cookie ?? "").includes("good-session") ? authState.user : null,
    ),
  },
}));

const USER = { id: 42, name: "Ada Bee", email: "ada@example.com", role: "user" };
const WORKSPACE = {
  contacts: [],
  deals: [],
  tasks: [],
  activity: [],
  settings: { currency: "USD", userName: "Ada Bee", userRole: "Sales Rep", workspace: "Ada Hive" },
};

const realFetch = globalThis.fetch;
let origin = "";
let close: () => void = () => {};
let supabaseFetch: ((url: string, init?: RequestInit) => Promise<Response>) & { mock: { calls: [string, RequestInit][] } } | null = null;

function installSupabaseFetch(handler: (url: string, init?: RequestInit) => Promise<Response>) {
  supabaseFetch = vi.fn(handler) as never;
  vi.stubGlobal("fetch", async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith("https://fxdpsthmtouealgsjcbz.supabase.co")) {
      return (supabaseFetch as unknown as (u: string, i?: RequestInit) => Promise<Response>)(url, init);
    }
    return realFetch(input as never, init);
  });
}

const call = (path: string, init: RequestInit = {}) =>
  realFetch(origin + path, { ...init, headers: { "x-forwarded-host": "app.example", ...(init.headers ?? {}) } });

const signedIn = { cookie: "good-session=1" };

beforeEach(() => {
  vi.mocked(db.getWorkspace).mockReset();
  vi.mocked(db.saveWorkspace).mockReset().mockResolvedValue(undefined as never);
  authState.user = USER;
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  const app = express();
  app.use(express.json({ limit: "256kb" }));
  registerBeeSalesAuthRoutes(app);
  const listener = app.listen(0);
  origin = `http://127.0.0.1:${(listener.address() as AddressInfo).port}`;
  close = () => listener.close();
});

afterEach(() => {
  close();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  supabaseFetch = null;
});

describe("BeeSales workspace API (login-first)", () => {
  it("rejects workspace reads and writes while signed out", async () => {
    const read = await call("/api/workspace");
    expect(read.status).toBe(401);

    const write = await call("/api/workspace", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: WORKSPACE }),
    });
    expect(write.status).toBe(401);
    expect(db.saveWorkspace).not.toHaveBeenCalled();

    const me = await call("/api/auth/me");
    expect(me.status).toBe(401);
  });

  it("returns the signed-in user's saved workspace", async () => {
    vi.mocked(db.getWorkspace).mockResolvedValue(WORKSPACE as never);
    const res = await call("/api/workspace", { headers: signedIn });
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ data: WORKSPACE });
    expect(db.getWorkspace).toHaveBeenCalledWith(USER.id);
  });

  it("returns data:null on first sign-in so the client starts clean (no demo seed)", async () => {
    vi.mocked(db.getWorkspace).mockResolvedValue(null as never);
    const res = await call("/api/workspace", { headers: signedIn });
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ data: null });
  });

  it("saves a valid workspace for the signed-in user", async () => {
    const res = await call("/api/workspace", {
      method: "PUT",
      headers: { ...signedIn, "Content-Type": "application/json" },
      body: JSON.stringify({ data: WORKSPACE }),
    });
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
    expect(db.saveWorkspace).toHaveBeenCalledWith(USER.id, WORKSPACE);
  });

  it("rejects malformed workspace payloads", async () => {
    for (const data of [null, {}, { contacts: [], deals: [] }, "nope", 42]) {
      const res = await call("/api/workspace", {
        method: "PUT",
        headers: { ...signedIn, "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      });
      expect(res.status).toBe(400);
    }
    expect(db.saveWorkspace).not.toHaveBeenCalled();
  });

  it("rejects oversized workspace payloads with 413", async () => {
    const huge = { ...WORKSPACE, contacts: [{ id: "c1", name: "x".repeat(70_000) }] };
    const res = await call("/api/workspace", {
      method: "PUT",
      headers: { ...signedIn, "Content-Type": "application/json" },
      body: JSON.stringify({ data: huge }),
    });
    expect(res.status).toBe(413);
    expect(db.saveWorkspace).not.toHaveBeenCalled();
  });

  it("rejects cross-origin writes (CSRF guard)", async () => {
    const res = await call("/api/workspace", {
      method: "PUT",
      headers: { ...signedIn, "Content-Type": "application/json", Origin: "https://evil.example" },
      body: JSON.stringify({ data: WORKSPACE }),
    });
    expect(res.status).toBe(403);
    expect(db.saveWorkspace).not.toHaveBeenCalled();
  });

  it("keeps retired password endpoints retired (404, not SPA HTML)", async () => {
    for (const path of ["/api/auth/signup", "/api/auth/signin"]) {
      const res = await call(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      expect(res.status).toBe(404);
    }
  });

  it("sign-out clears the session cookie", async () => {
    const res = await call("/api/auth/signout", { method: "POST", headers: signedIn });
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie") ?? "").toContain(`${COOKIE_NAME}=;`);
  });

  it("restores a workspace from Supabase when MySQL has none", async () => {
    vi.stubEnv("SUPABASE_URL", "https://fxdpsthmtouealgsjcbz.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key");
    vi.mocked(db.getWorkspace).mockResolvedValue(null as never);
    installSupabaseFetch(async () =>
      new Response(JSON.stringify([{ data: WORKSPACE }]), { status: 200, headers: { "Content-Type": "application/json" } }),
    );
    const res = await call("/api/workspace", { headers: signedIn });
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ data: WORKSPACE });
    expect(supabaseFetch).toHaveBeenCalledOnce();
    const [url, init] = (supabaseFetch as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0];
    expect(url).toContain("/rest/v1/beesales_workspaces?user_id=eq.42");
    expect((init.headers as Record<string, string>).apikey).toBe("test-service-role-key");
  });

  it("falls back to Supabase when the primary store save fails", async () => {
    vi.stubEnv("SUPABASE_URL", "https://fxdpsthmtouealgsjcbz.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key");
    vi.mocked(db.saveWorkspace).mockRejectedValueOnce(new Error("db unavailable"));
    installSupabaseFetch(async () => new Response(null, { status: 201 }));
    const res = await call("/api/workspace", {
      method: "PUT",
      headers: { ...signedIn, "Content-Type": "application/json" },
      body: JSON.stringify({ data: WORKSPACE }),
    });
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true, stored: "supabase" });
  });

  it("mirrors successful saves to Supabase when configured", async () => {
    vi.stubEnv("SUPABASE_URL", "https://fxdpsthmtouealgsjcbz.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key");
    installSupabaseFetch(async () => new Response(null, { status: 201 }));
    const res = await call("/api/workspace", {
      method: "PUT",
      headers: { ...signedIn, "Content-Type": "application/json" },
      body: JSON.stringify({ data: WORKSPACE }),
    });
    expect(res.status).toBe(200);
    // Mirror is fire-and-forget; let it land.
    await vi.waitFor(() => expect(supabaseFetch).toHaveBeenCalled());
    const [url] = (supabaseFetch as unknown as { mock: { calls: [string][] } }).mock.calls[0];
    expect(url).toContain("on_conflict=user_id");
  });
});
