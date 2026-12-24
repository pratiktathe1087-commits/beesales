/** Email sign-in and per-user storage on Supabase. The publishable key is public by design; RLS protects rows. */
import { useEffect, useState } from "react";

const URL_ = "https://fxdpsthmtouealgsjcbz.supabase.co";
const KEY = "sb_publishable_HA427mE25tnAcde7AJS3Yw_pYH5Zzuy";
const STORE = "bee-session";
type Session = { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email?: string; phone?: string } };

const read = (): Session | null => { try { return JSON.parse(localStorage.getItem(STORE) ?? "null"); } catch { return null; } };
const write = (s: Session | null) => { s ? localStorage.setItem(STORE, JSON.stringify(s)) : localStorage.removeItem(STORE); };

async function auth(path: string, body: object) {
  const res = await fetch(`${URL_}/auth/v1/${path}`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.msg ?? json.error_description ?? "Sign-in failed. Please try again.");
  if (json.access_token) write({ ...json, expires_at: Math.floor(Date.now() / 1000) + json.expires_in });
  return Boolean(json.access_token);
}
export const signIn = (email: string, password: string) => auth("token?grant_type=password", { email, password });
export const signUp = (email: string, password: string) => auth("signup", { email, password });

export const emailLink = (email: string) => auth(`otp?redirect_to=${encodeURIComponent(window.location.origin)}`, { email });
export const sendCode = (phone: string) => auth("otp", { phone });
export const verifyCode = (phone: string, token: string) => auth("verify", { type: "sms", phone, token });
export const oauth = (provider: string) =>
  window.location.assign(`${URL_}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(window.location.origin)}`);
export async function enabledMethods(): Promise<Record<string, boolean>> {
  try { return (await (await fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: KEY } })).json()).external ?? {}; } catch { return {}; }
}

/** Finish a Google/GitHub or email-link redirect, which returns tokens in the URL fragment. */
async function fromRedirect() {
  const p = new URLSearchParams(window.location.hash.slice(1));
  const access_token = p.get("access_token"), refresh_token = p.get("refresh_token");
  if (!access_token || !refresh_token) return;
  window.history.replaceState(null, "", window.location.pathname);
  const res = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: KEY, Authorization: `Bearer ${access_token}` } });
  if (res.ok) write({ access_token, refresh_token, expires_at: Math.floor(Date.now() / 1000) + Number(p.get("expires_in") ?? 3600), user: await res.json() });
}

async function session() {
  await fromRedirect();
  const s = read();
  if (!s || s.expires_at > Date.now() / 1000 + 60) return s;
  try { await auth("token?grant_type=refresh_token", { refresh_token: s.refresh_token }); } catch { write(null); }
  return read();
}

/** Same shape as the old /api/workspace calls: GET returns {data}, PUT saves it. */
export async function workspaceFetch(_url: string, init: RequestInit = {}) {
  const s = await session();
  if (!s) return new Response("{}", { status: 401 });
  const headers = { apikey: KEY, Authorization: `Bearer ${s.access_token}`, "Content-Type": "application/json" };
  const table = `${URL_}/rest/v1/bee_user_data`;
  if (init.method === "PUT") {
    const { data } = JSON.parse(String(init.body));
    return fetch(`${table}?on_conflict=user_id`, { method: "POST", headers: { ...headers, Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ user_id: s.user.id, data, updated_at: new Date().toISOString() }) });
  }
  const res = await fetch(`${table}?select=data`, { headers });
  if (!res.ok) return res;
  const rows = await res.json();
  return new Response(JSON.stringify({ data: rows[0]?.data ?? null }));
}

export function useSupaAuth() {
  const [user, setUser] = useState<{ id: string; name: string; email: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    void session().then((s) => {
      if (s) setUser({ id: s.user.id, email: s.user.email || s.user.phone || "", name: s.user.email?.split("@")[0] || s.user.phone || "You", role: "user" });
      setLoading(false);
    });
  }, []);
  const logout = async () => { write(null); window.location.reload(); };
  return { user, loading, logout };
}
