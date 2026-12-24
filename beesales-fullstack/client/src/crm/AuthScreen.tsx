import { ArrowRight, Eye, Hexagon, ShieldCheck, Lock, Zap } from "lucide-react";
import { loginErrorMessage, startLogin } from "@/const";
import { cn } from "@/lib/utils";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

type Provider = "manus" | "google" | "microsoft" | "github";

const PROVIDERS: { key: Provider; label: string; hint: string }[] = [
  { key: "google", label: "Continue with Google", hint: "Fastest for most teams" },
  { key: "microsoft", label: "Continue with Microsoft", hint: "Work or school account" },
  { key: "github", label: "Continue with GitHub", hint: "For builders & devs" },
  { key: "manus", label: "Continue with BeeSales account", hint: "Secure platform sign-in" },
];

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.3v3.1C3.3 21.3 7.3 24 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.3a12 12 0 0 0 0 11l4.1-3.1Z" />
      <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.5l4.1 3.1c.9-2.8 3.5-4.9 6.6-4.9Z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <rect x="3" y="3" width="8.5" height="8.5" fill="#F25022" />
      <rect x="12.5" y="3" width="8.5" height="8.5" fill="#7FBA00" />
      <rect x="3" y="12.5" width="8.5" height="8.5" fill="#00A4EF" />
      <rect x="12.5" y="12.5" width="8.5" height="8.5" fill="#FFB900" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
      <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.4-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.3 4.7 18.3 5 18.3 5c.6 1.6.2 2.8.1 3.1.7.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6a11.5 11.5 0 0 0 7.9-10.9C23.5 5.7 18.3.5 12 .5Z" />
    </svg>
  );
}

function ManusIcon() {
  return (
    <span className="relative inline-flex h-5 w-5 items-center justify-center" aria-hidden="true">
      <Hexagon className="h-5 w-5 fill-emerald-500 text-emerald-500" strokeWidth={1.5} />
      <span className="absolute text-[9px] font-black text-emerald-950">B</span>
    </span>
  );
}

const ICONS: Record<Provider, () => React.ReactNode> = {
  google: GoogleIcon,
  microsoft: MicrosoftIcon,
  github: GitHubIcon,
  manus: ManusIcon,
};

export function AuthScreen({ onGuest }: { onGuest: () => void }) {
  // Sign-in needs the platform config; hide it on demo-only hosts so no button is broken.
  const canSignIn = Boolean(window.__MANUS_CONFIG__?.projectId);
  const error = loginErrorMessage();
  const inFrame = typeof window !== "undefined" && window.self !== window.top;

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Brand panel */}
      <div className="relative hidden w-[42%] overflow-hidden bg-emerald-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-emerald-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-red-600/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="relative inline-flex h-11 w-11 items-center justify-center">
            <Hexagon className="h-11 w-11 fill-emerald-500 text-emerald-500" strokeWidth={1.5} />
            <span className="absolute text-lg font-black text-emerald-950">B</span>
          </span>
          <span className="text-xl font-black tracking-tight text-white">BeeSales</span>
        </div>
        <div className="relative">
          <h1 className="text-4xl leading-tight font-black tracking-tight text-white">
            Your pipeline,<br />in full flight.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-emerald-100/80">
            BeeSales keeps every contact, deal and follow-up humming — with secure sign-in and your data synced to your own private workspace.
          </p>
          <ul className="mt-8 space-y-3 text-sm font-medium text-emerald-50">
            <li className="flex items-center gap-2.5"><ShieldCheck className="h-5 w-5 text-emerald-400" /> Sign in securely with Google, Microsoft, GitHub or your BeeSales account</li>
            <li className="flex items-center gap-2.5"><Lock className="h-5 w-5 text-emerald-400" /> No password stored here — your identity stays with your provider</li>
            <li className="flex items-center gap-2.5"><ArrowRight className="h-5 w-5 text-emerald-400" /> Your workspace is private to your account and saved on the server</li>
            <li className="flex items-center gap-2.5"><Eye className="h-5 w-5 text-emerald-400" /> Clients can peek instantly with the guest demo — no sign-up needed</li>
          </ul>
        </div>
        <p className="relative text-xs text-emerald-100/50">BeeSales CRM · secure sign-in · works on any device</p>
      </div>

      {/* Sign-in panel */}
      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="animate-fade-up w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="relative inline-flex h-10 w-10 items-center justify-center">
              <Hexagon className="h-10 w-10 fill-emerald-500 text-emerald-500" strokeWidth={1.5} />
              <span className="absolute text-base font-black text-emerald-950">B</span>
            </span>
            <span className="text-lg font-black tracking-tight">BeeSales</span>
          </div>

          <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Welcome to BeeSales</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {canSignIn ? "Sign in to open your private workspace." : "Explore the live demo with sample data. It stays in this browser."}
          </p>

          {error ? (
            <p className="mt-5 rounded-lg bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-600 ring-1 ring-red-500/25 dark:text-red-300">{error}</p>
          ) : null}
          {inFrame ? (
            <p className="mt-5 flex items-start gap-2 rounded-lg bg-emerald-500/10 px-3 py-2.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300">
              <Zap className="mt-0.5 h-4 w-4 shrink-0" />
              Tip: provider sign-in works best in a full browser tab. If a button asks you to open a new tab, do that — your workspace will be waiting.
            </p>
          ) : null}

          <div className="mt-6 space-y-3">
            {canSignIn && PROVIDERS.map((p) => {
              const Icon = ICONS[p.key];
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => startLogin(p.key)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left shadow-sm transition hover:border-emerald-500/60 hover:bg-accent",
                    p.key === "google" && "ring-1 ring-emerald-500/20",
                  )}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background ring-1 ring-border">
                    <Icon />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-foreground">{p.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{p.hint}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              );
            })}
          </div>

          <div className={cn("mt-6 flex items-center gap-3", !canSignIn && "hidden")} aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            <span className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">or</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <button
            type="button"
            onClick={onGuest}
            className="mt-4 flex w-full items-center gap-3 rounded-xl border border-dashed border-emerald-500/50 bg-emerald-500/5 px-4 py-3 text-left transition hover:border-emerald-500 hover:bg-emerald-500/10"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <Eye className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-foreground">Continue as guest — live demo</span>
              <span className="block truncate text-xs text-muted-foreground">For clients: explore sample data, nothing is saved to any account</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>

          <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            Secured sign-in: your password never touches BeeSales. Sessions use HttpOnly, Secure cookies, and every workspace read/write is checked against your signed-in account on the server.
          </p>
        </div>
      </div>
    </div>
  );
}
