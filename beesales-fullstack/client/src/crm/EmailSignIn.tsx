import { useEffect, useState } from "react";
import { emailLink, enabledMethods, oauth, sendCode, signIn, signUp, verifyCode } from "./supa";

export function EmailSignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [methods, setMethods] = useState<Record<string, boolean>>({});
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => { void enabledMethods().then(setMethods); }, []);
  const run = async (job: () => Promise<unknown>) => {
    setBusy(true); setMsg("");
    try { await job(); } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };
  const submit = async (create: boolean) => {
    if (!email.includes("@") || password.length < 8) return setMsg("Enter your email and a password of at least 8 characters.");
    setBusy(true); setMsg("");
    try {
      if (await (create ? signUp : signIn)(email.trim(), password)) window.location.reload();
      else setMsg("Check your email to confirm your account, then sign in.");
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };
  const field = "w-full rounded-xl border border-border bg-card px-4 py-3 text-sm";
  return (
    <div>
    <form className="mt-6 space-y-3" onSubmit={(e) => { e.preventDefault(); void submit(false); }}>
      <input className={field} type="email" placeholder="Email" aria-label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className={field} type="password" placeholder="Password" aria-label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {msg && <p role="alert" className="text-sm font-semibold text-red-500">{msg}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white">Sign in</button>
      <button type="button" disabled={busy} onClick={() => void submit(true)} className="w-full rounded-xl border border-border px-4 py-3 text-sm font-bold">Create account</button>
      <button type="button" disabled={busy} className="text-sm underline" onClick={() => void run(async () => {
        if (!email.includes("@")) throw new Error("Enter your email first.");
        await emailLink(email.trim()); setMsg("Check your email for a sign-in link.");
      })}>Forgot password? Email me a sign-in link</button>
    </form>
    <div className="mt-3 space-y-3">
      {["google", "github"].filter((p) => methods[p]).map((p) => (
        <button key={p} type="button" onClick={() => oauth(p)} className={`${field} font-bold`}>Continue with {p === "google" ? "Google" : "GitHub"}</button>
      ))}
      {methods.phone && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void run(async () => {
          if (!sent) { await sendCode(phone.replace(/\s/g, "")); setSent(true); return; }
          if (await verifyCode(phone.replace(/\s/g, ""), code.trim())) window.location.reload();
        }); }}>
          <input className={field} type="tel" aria-label="Phone number" placeholder="Phone, e.g. +91 98765 43210" value={phone} onChange={(e) => { setPhone(e.target.value); setSent(false); }} />
          {sent && <input className={field} inputMode="numeric" aria-label="Code" placeholder="Code from SMS" value={code} onChange={(e) => setCode(e.target.value)} />}
          <button disabled={busy} className={`${field} font-bold`}>{sent ? "Verify code" : "Send code to phone"}</button>
        </form>
      )}
    </div>
    </div>
  );
}
