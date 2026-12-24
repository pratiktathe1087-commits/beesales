import type { CurrencyCode, LeadStatus, Stage } from "./types";

export const STAGES: Stage[] = ["Lead", "Contacted", "Proposal", "Negotiation", "Closed Won"];

export const STAGE_META: Record<Stage, { dot: string; badge: string; hex: string }> = {
  Lead: { dot: "bg-slate-400", badge: "bg-slate-500/10 text-slate-600 dark:text-slate-300 ring-slate-500/20", hex: "#94a3b8" },
  Contacted: { dot: "bg-slate-500", badge: "bg-slate-500/10 text-slate-600 dark:text-slate-300 ring-slate-500/20", hex: "#64748b" },
  Proposal: { dot: "bg-red-500", badge: "bg-red-500/10 text-red-600 dark:text-red-300 ring-red-500/20", hex: "#ef4444" },
  Negotiation: { dot: "bg-emerald-500", badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 ring-emerald-500/25", hex: "#10b981" },
  "Closed Won": { dot: "bg-emerald-500", badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 ring-emerald-500/20", hex: "#10b981" },
};

export const LEAD_STATUSES: LeadStatus[] = ["Hot Lead", "Customer", "Prospect", "Churned"];

export const STATUS_BADGE: Record<LeadStatus, string> = {
  "Hot Lead": "bg-rose-500/10 text-rose-600 dark:text-rose-300 ring-rose-500/25",
  Customer: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 ring-emerald-500/25",
  Prospect: "bg-slate-500/10 text-slate-600 dark:text-slate-300 ring-slate-500/25",
  Churned: "bg-slate-500/10 text-slate-500 dark:text-slate-400 ring-slate-500/25",
};

export const OWNERS = ["Ava Chen", "Marcus Webb", "Priya Nair", "Leo Fischer"];

export const CURRENCIES: { code: CurrencyCode; label: string; symbol: string; rate: number }[] = [
  { code: "USD", label: "US Dollar ($)", symbol: "$", rate: 1 },
  { code: "EUR", label: "Euro (€)", symbol: "€", rate: 0.92 },
  { code: "INR", label: "Indian Rupee (₹)", symbol: "₹", rate: 83.5 },
];

export function money(usd: number, currency: CurrencyCode): string {
  const c = CURRENCIES.find((x) => x.code === currency) ?? CURRENCIES[0];
  if (!Number.isFinite(usd)) return `${c.symbol}0`;
  const v = usd * c.rate;
  if (Math.abs(v) >= 100000) return `${c.symbol}${(v / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (Math.abs(v) >= 10000) return `${c.symbol}${(v / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  if (Math.abs(v) >= 1000) return `${c.symbol}${(v / 1000).toFixed(2).replace(/0$/, "").replace(/\.$/, "")}k`;
  return `${c.symbol}${Math.round(v).toLocaleString("en-US")}`;
}

export function moneyFull(usd: number, currency: CurrencyCode): string {
  const c = CURRENCIES.find((x) => x.code === currency) ?? CURRENCIES[0];
  if (!Number.isFinite(usd)) return `${c.symbol}0`;
  return `${c.symbol}${Math.round(usd * c.rate).toLocaleString("en-US")}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export const AVATAR_COLORS = [
  "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  "bg-red-500/15 text-red-600 dark:text-red-300",
  "bg-rose-500/15 text-rose-600 dark:text-rose-300",
];

export function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function fmtDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function relTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now"; // includes future timestamps (clock skew)
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const d = new Date(baseISO + "T00:00:00");
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}
