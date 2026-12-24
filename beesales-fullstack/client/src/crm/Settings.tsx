import { Building2, Database, Moon, RefreshCw, Sun, User } from "lucide-react";
import { useEffect, useState } from "react";
import { CURRENCIES } from "./constants";
import type { CrmData, CurrencyCode } from "./types";
import { Avatar, Field, inputCls, selectCls } from "./ui";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";

export function Settings({ data, onSaveSettings, onReset, onLoadSample }: {
  data: CrmData;
  onSaveSettings: (s: CrmData["settings"]) => void;
  onReset: () => void;
  onLoadSample: () => void;
}) {
  const { theme, toggleTheme } = useTheme();
  const s = data.settings;
  const [name, setName] = useState(s.userName);
  const [role, setRole] = useState(s.userRole);
  const [workspace, setWorkspace] = useState(s.workspace);
  const [currency, setCurrency] = useState<CurrencyCode>(s.currency);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setName(s.userName); setRole(s.userRole); setWorkspace(s.workspace); setCurrency(s.currency);
  }, [s.userName, s.userRole, s.workspace, s.currency]);

  const dirty = name !== s.userName || role !== s.userRole || workspace !== s.workspace || currency !== s.currency;

  const save = () => {
    if (!name.trim() || !workspace.trim()) return;
    onSaveSettings({ userName: name.trim(), userRole: role.trim() || "Sales Rep", workspace: workspace.trim(), currency });
  };

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-5">
      <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"><User className="h-5 w-5" /></span>
          <div>
            <h3 className="font-bold text-foreground">Profile & workspace</h3>
            <p className="text-sm text-muted-foreground">Shown in the header, profile menu and activity feed.</p>
          </div>
        </div>
        <div className="mb-5 flex items-center gap-4 rounded-xl border border-border bg-background/60 p-4">
          <Avatar name={name || s.userName} size="lg" />
          <div>
            <p className="font-bold text-foreground">{name || s.userName}</p>
            <p className="text-sm text-muted-foreground">{role || s.userRole} · {workspace || s.workspace}</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Role"><input className={inputCls} value={role} onChange={(e) => setRole(e.target.value)} placeholder="Sales Manager" /></Field>
          <Field label="Workspace name"><input className={inputCls} value={workspace} onChange={(e) => setWorkspace(e.target.value)} /></Field>
          <Field label="Currency">
            <select className={selectCls} value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
          </Field>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Switching currency instantly reformats every figure in BeeSales — stored values stay untouched.</p>
        <div className="mt-5 flex justify-end">
          <button onClick={save} disabled={!dirty} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-emerald-50 shadow-sm transition enabled:hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40">
            Save settings
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              {theme === "dark" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </span>
            <div>
              <h3 className="font-bold text-foreground">Appearance</h3>
              <p className="text-sm text-muted-foreground">BeeSales defaults to a deep hive-dark theme. Light mode is warm paper.</p>
            </div>
          </div>
          <button onClick={toggleTheme} className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold shadow-sm transition hover:bg-accent">
            {theme === "dark" ? <Sun className="h-4 w-4 text-emerald-500" /> : <Moon className="h-4 w-4 text-emerald-500" />}
            Switch to {theme === "dark" ? "light" : "dark"} mode
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"><Database className="h-5 w-5" /></span>
          <div>
            <h3 className="font-bold text-foreground">Data</h3>
            <p className="text-sm text-muted-foreground">Signed-in workspaces sync to your account on the server. The guest demo never leaves this browser.</p>
          </div>
        </div>
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-background/60 p-3.5"><p className="tabular text-lg font-extrabold text-foreground">{data.contacts.length}</p><p className="text-xs text-muted-foreground">contacts stored</p></div>
          <div className="rounded-lg border border-border bg-background/60 p-3.5"><p className="tabular text-lg font-extrabold text-foreground">{data.deals.length}</p><p className="text-xs text-muted-foreground">deals stored</p></div>
          <div className="rounded-lg border border-border bg-background/60 p-3.5"><p className="tabular text-lg font-extrabold text-foreground">{data.tasks.length}</p><p className="text-xs text-muted-foreground">tasks stored</p></div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button onClick={onLoadSample} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-sm font-semibold shadow-sm transition hover:bg-accent">
            <RefreshCw className="h-4 w-4 text-emerald-500" /> Load sample data
          </button>
          {confirmReset ? (
            <>
              <span className="text-sm font-semibold text-rose-600 dark:text-rose-300">Erase everything and start fresh?</span>
              <button onClick={onReset} className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-rose-500">Yes, reset all</button>
              <button onClick={() => setConfirmReset(false)} className="rounded-lg border border-border px-3.5 py-2 text-sm font-semibold transition hover:bg-accent">Cancel</button>
            </>
          ) : (
            <button onClick={() => setConfirmReset(true)} className={cn("inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-sm font-semibold shadow-sm transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300")}>
              <Database className="h-4 w-4" /> Reset demo data
            </button>
          )}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Building2 className="h-3.5 w-3.5" /> Workspace: {s.workspace} · Currency: {CURRENCIES.find((c) => c.code === s.currency)?.label}</p>
      </section>
    </div>
  );
}
