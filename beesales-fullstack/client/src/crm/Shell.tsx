import { Bell, Briefcase, Building2, Calendar, ChevronDown, ChevronLeft, ChevronRight, CircleCheckBig, Eye, Hexagon, LayoutDashboard, ListTodo, Loader2, LogOut, Menu as MenuIcon, Moon, Phone, Plus, Search, Settings as SettingsIcon, SquareKanban, Sun, Trash2, TrendingUp, UserPlus, Users, X, Zap } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AuthScreen } from "./AuthScreen";
import { useAuth } from "@/_core/hooks/useAuth";
import { Contacts, ContactDrawer } from "./Contacts";
import { Dashboard } from "./Dashboard";
import { ContactForm, DealForm, type ContactDraft, type DealDraft } from "./forms";
import { Pipeline, DealDrawer } from "./Pipeline";
import { Settings as SettingsView } from "./Settings";
import { TaskForm, type TaskDraft } from "./taskform";
import { Tasks } from "./Tasks";
import { money, relTime, todayISO, uid } from "./constants";
import { seedData } from "./seed";
import type { Activity, Contact, CrmData, Deal, Stage, Task, ViewKey } from "./types";
import { Avatar, Menu, MenuItem, useClickOutside } from "./ui";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "beesales-v1";
const GUEST_STORAGE_KEY = "beesales-guest-demo-v1";

function validData(v: unknown): v is CrmData {
  if (!v || typeof v !== "object") return false;
  const d = v as Record<string, unknown>;
  return Array.isArray(d.contacts) && Array.isArray(d.deals) && Array.isArray(d.tasks) && Array.isArray(d.activity)
    && !!d.settings && typeof d.settings === "object";
}

function loadLocalData(): CrmData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CrmData;
      if (validData(parsed)) return parsed;
    }
  } catch { /* fall through to seed */ }
  return seedData();
}

function emptyData(userName = ""): CrmData {
  // Clean first-sign-in workspace: no demo/sample records. The user adds
  // their own contacts, deals and tasks after signing in.
  return {
    contacts: [], deals: [], tasks: [], activity: [],
    settings: { currency: "USD", userName, userRole: "Sales Rep", workspace: "My BeeSales Workspace" },
  };
}

function loadGuestData(): CrmData {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CrmData;
      if (validData(parsed)) return parsed;
    }
  } catch { /* fall through to seed */ }
  const seeded = seedData();
  seeded.settings = { ...seeded.settings, userName: "Guest Demo", userRole: "Guest · Demo", workspace: "BeeSales Demo Hive" };
  return seeded;
}

const NAV: { key: ViewKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "pipeline", label: "Pipeline", icon: SquareKanban },
  { key: "contacts", label: "Contacts", icon: Users },
  { key: "tasks", label: "Tasks", icon: ListTodo },
  { key: "settings", label: "Settings", icon: SettingsIcon },
];

const VIEW_TITLES: Record<ViewKey, { title: string; sub: string }> = {
  dashboard: { title: "Dashboard", sub: "Your pipeline, in full flight" },
  pipeline: { title: "Sales Pipeline", sub: "From first buzz to closed won" },
  contacts: { title: "Contacts & Companies", sub: "Everyone in the hive" },
  tasks: { title: "Tasks & Follow-ups", sub: "Never miss a beat" },
  settings: { title: "Settings", sub: "Make BeeSales yours" },
};

function Logo() {
  return (
    <span className="relative inline-flex h-10 w-10 items-center justify-center">
      <Hexagon className="h-10 w-10 fill-emerald-500 text-emerald-500 drop-shadow-[0_0_14px_rgba(16,185,129,0.45)]" strokeWidth={1.5} />
      <span className="absolute text-base font-black text-emerald-50">B</span>
    </span>
  );
}

export function Shell() {
  const { theme, toggleTheme } = useTheme();
  const { user: sessionUser, loading: authLoading, logout } = useAuth();
  const authUser = sessionUser
    ? { id: sessionUser.id, name: sessionUser.name ?? "", email: sessionUser.email ?? "", role: sessionUser.role }
    : null;
  const authChecked = !authLoading;
  // Login-first: nothing is shown until the user signs in or explicitly
  // chooses the guest demo. Guest data lives under its own key and is
  // NEVER synced to any account or server workspace.
  const [enteredMode, setEnteredMode] = useState<"none" | "account" | "guest">("none");
  const isGuest = enteredMode === "guest";
  const activeUser = isGuest
    ? { id: 0, name: "Guest Demo", email: "guest demo — not signed in", role: "guest" }
    : authUser;
  // Starts empty on purpose: before the user signs in or picks the guest
  // demo, no CRM data (demo, cached, or personal) is loaded into state.
  const [data, setData] = useState<CrmData>(() => emptyData());
  const [view, setView] = useState<ViewKey>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [contactFormOpen, setContactFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [dealFormOpen, setDealFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskPreset, setTaskPreset] = useState<{ contactId?: string; dealId?: string }>({});
  const [notifRead, setNotifRead] = useState(false);

  const addRef = useClickOutside(() => setAddOpen(false));
  const bellRef = useClickOutside(() => setBellOpen(false));
  const profileRef = useClickOutside(() => setProfileOpen(false));
  const paletteInputRef = useRef<HTMLInputElement>(null);

  // Session comes from trpc.auth.me (Manus OAuth cookie / Preview Bearer fallback) via useAuth above.
  // Returning from an OAuth redirect with a live session enters account mode;
  // a fresh visit still starts at the login gate (login-first requirement).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("oauth_return")) return;
    if (sessionUser && enteredMode === "none") setEnteredMode("account");
    params.delete("oauth_return");
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, [sessionUser, enteredMode]);

  // Hydrate from the database once signed in; seed (and save) on first sign-in.
  // If the server workspace is empty but this browser already has local CRM
  // data, migrate that data up once instead of overwriting it with the seed.
  const hydratedFor = useRef<number | null>(null);
  useEffect(() => {
    if (!authUser || enteredMode !== "account" || hydratedFor.current === authUser.id) return;
    hydratedFor.current = authUser.id;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/workspace", { credentials: "include" });
        if (!res.ok) return;
        const body = (await res.json()) as { data?: unknown };
        if (cancelled) return;
        if (validData(body.data)) {
          setData(body.data);
          return;
        }
        // First sign-in with no server workspace: migrate this browser's
        // existing account data only when it actually holds records;
        // otherwise start clean and empty (no sample data is imposed).
        let initial: CrmData = emptyData(authUser.name ?? "");
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          const local = raw ? (JSON.parse(raw) as CrmData) : null;
          if (local && validData(local) && (local.contacts.length > 0 || local.deals.length > 0 || local.tasks.length > 0)) {
            initial = local;
          }
        } catch { /* keep the clean workspace */ }
        if (authUser.name) initial.settings = { ...initial.settings, userName: authUser.name };
        setData(initial);
        fetch("/api/workspace", {
          method: "PUT", credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: initial }),
        }).catch(() => { /* localStorage fallback below still persists */ });
      } catch { /* keep local data */ }
    })();
    return () => { cancelled = true; };
  }, [authUser?.id, enteredMode]);

  // Guest entry: load the isolated demo dataset (never the account cache).
  useEffect(() => {
    if (enteredMode !== "guest") return;
    setData(loadGuestData());
    hydratedFor.current = null;
  }, [enteredMode]);

  // Persist locally always; sync to the database when signed in.
  const saveTimer = useRef<number | null>(null);
  useEffect(() => {
    if (enteredMode === "guest") {
      try { localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(data)); } catch { /* storage unavailable */ }
      return;
    }
    if (enteredMode !== "account") return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* storage unavailable */ }
    if (!authUser) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      fetch("/api/workspace", {
        method: "PUT", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      }).catch(() => { /* local copy remains the fallback */ });
    }, 600);
  }, [data, authUser, enteredMode]);

  useEffect(() => () => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
        setPaletteQuery("");
        setPaletteIndex(0);
      }
      if (e.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (paletteOpen) setTimeout(() => paletteInputRef.current?.focus(), 30);
  }, [paletteOpen]);

  const log = (text: string, kind: Activity["kind"], refId?: string): Activity => ({ id: uid(), text, kind, at: new Date().toISOString(), refId });
  const currency = data.settings.currency;
  const toUsd = (v: number) => (currency === "EUR" ? v / 0.92 : currency === "INR" ? v / 83.5 : v);
  const today = todayISO();

  const overdueCount = data.tasks.filter((t) => !t.done && t.due < today).length;
  const dueTodayCount = data.tasks.filter((t) => !t.done && t.due === today).length;
  const hotCount = data.contacts.filter((c) => c.status === "Hot Lead").length;
  const notifCount = notifRead ? 0 : overdueCount + hotCount;
  const notifications = useMemo(() => {
    const items: { id: string; text: string; kind: "alert" | "hot"; at?: string }[] = [];
    data.tasks.filter((t) => !t.done && t.due < today).slice(0, 4).forEach((t) => items.push({ id: `task-${t.id}`, text: `Overdue: ${t.title}`, kind: "alert" }));
    data.tasks.filter((t) => !t.done && t.due === today).slice(0, 3).forEach((t) => items.push({ id: `today-${t.id}`, text: `Due today: ${t.title}`, kind: "hot" }));
    data.contacts.filter((c) => c.status === "Hot Lead").slice(0, 3).forEach((c) => items.push({ id: `hot-${c.id}`, text: `Hot lead: ${c.name} (${c.company})`, kind: "hot" }));
    return items;
  }, [data, today]);

  /* ---------- mutations ---------- */
  const moveDeal = (dealId: string, stage: Stage) => {
    setData((d) => {
      const deal = d.deals.find((x) => x.id === dealId);
      if (!deal || deal.stage === stage) return d;
      return {
        ...d,
        deals: d.deals.map((x) => (x.id === dealId ? { ...x, stage } : x)),
        activity: [log(`Deal moved to ${stage}: ${deal.title}`, "deal", dealId), ...d.activity].slice(0, 60),
      };
    });
    const deal = data.deals.find((x) => x.id === dealId);
    if (deal && deal.stage !== stage) toast.success(stage === "Closed Won" ? `Closed won: ${deal.title}` : `Deal moved to ${stage}`);
  };

  const saveDeal = (deal: Deal) => {
    setData((d) => ({
      ...d,
      deals: d.deals.map((x) => (x.id === deal.id ? deal : x)),
      activity: [log(`Deal updated: ${deal.title} (${money(deal.value, currency)})`, "deal", deal.id), ...d.activity].slice(0, 60),
    }));
    toast.success("Deal saved");
  };

  const deleteDeal = (id: string) => {
    const deal = data.deals.find((x) => x.id === id);
    setData((d) => ({
      ...d,
      deals: d.deals.filter((x) => x.id !== id),
      tasks: d.tasks.filter((t) => t.dealId !== id),
      activity: [log(`Deal deleted: ${deal?.title ?? "Untitled"}`, "deal"), ...d.activity].slice(0, 60),
    }));
    setSelectedDealId(null);
    toast.success("Deal deleted");
  };

  const saveContactDraft = (draft: ContactDraft) => {
    if (editingContact) {
      const updated: Contact = { ...editingContact, ...draft };
      setData((d) => ({
        ...d,
        contacts: d.contacts.map((x) => (x.id === updated.id ? updated : x)),
        activity: [log(`Contact updated: ${updated.name} (${updated.company})`, "contact", updated.id), ...d.activity].slice(0, 60),
      }));
      toast.success("Contact updated");
    } else {
      const created: Contact = { id: uid(), ...draft, lastContacted: today };
      setData((d) => ({
        ...d,
        contacts: [created, ...d.contacts],
        activity: [log(`Contact created: ${created.name} (${created.company})`, "contact", created.id), ...d.activity].slice(0, 60),
      }));
      toast.success(`Contact created: ${created.name}`);
    }
    setContactFormOpen(false);
    setEditingContact(null);
  };

  const deleteContact = (id: string) => {
    const contact = data.contacts.find((x) => x.id === id);
    setData((d) => ({
      ...d,
      contacts: d.contacts.filter((x) => x.id !== id),
      deals: d.deals.filter((x) => x.contactId !== id),
      tasks: d.tasks.filter((t) => t.contactId !== id),
      activity: [log(`Contact deleted: ${contact?.name ?? "Unknown"}`, "contact"), ...d.activity].slice(0, 60),
    }));
    if (selectedContactId === id) setSelectedContactId(null);
    toast.success("Contact deleted");
  };

  const saveDealDraft = (draft: DealDraft) => {
    if (editingDeal) {
      const updated: Deal = { ...editingDeal, ...draft };
      setData((d) => ({
        ...d,
        deals: d.deals.map((x) => (x.id === updated.id ? updated : x)),
        activity: [log(`Deal updated: ${updated.title} (${money(updated.value, currency)})`, "deal", updated.id), ...d.activity].slice(0, 60),
      }));
      toast.success("Deal updated");
    } else {
      const created: Deal = { id: uid(), ...draft };
      const contact = data.contacts.find((c) => c.id === draft.contactId);
      setData((d) => ({
        ...d,
        deals: [created, ...d.deals],
        activity: [log(`Deal created: ${created.title} (${money(created.value, currency)})`, "deal", created.id), ...d.activity].slice(0, 60),
      }));
      toast.success(`Deal created${contact ? ` for ${contact.name}` : ""}`);
    }
    setDealFormOpen(false);
    setEditingDeal(null);
  };

  const saveTaskDraft = (draft: TaskDraft) => {
    if (editingTask) {
      const updated: Task = { ...editingTask, ...draft };
      setData((d) => ({
        ...d,
        tasks: d.tasks.map((x) => (x.id === updated.id ? updated : x)),
        activity: [log(`Task updated: ${updated.title}`, "task", updated.id), ...d.activity].slice(0, 60),
      }));
      toast.success("Task updated");
    } else {
      const created: Task = { id: uid(), ...draft, done: false };
      setData((d) => ({
        ...d,
        tasks: [created, ...d.tasks],
        activity: [log(`Task created: ${created.title}`, "task", created.id), ...d.activity].slice(0, 60),
      }));
      toast.success("Task created");
    }
    setTaskFormOpen(false);
    setEditingTask(null);
    setTaskPreset({});
  };

  const toggleTask = (id: string) => {
    const task = data.tasks.find((t) => t.id === id);
    if (!task) return;
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      activity: [log(task.done ? `Task reopened: ${task.title}` : `Task completed: ${task.title}`, "task", id), ...d.activity].slice(0, 60),
    }));
    toast.success(task.done ? "Task marked pending" : "Task completed — nice buzz");
  };

  const deleteTask = (id: string) => {
    const task = data.tasks.find((t) => t.id === id);
    setData((d) => ({
      ...d,
      tasks: d.tasks.filter((t) => t.id !== id),
      activity: [log(`Task deleted: ${task?.title ?? "Untitled"}`, "task"), ...d.activity].slice(0, 60),
    }));
    toast.success("Task deleted");
  };

  const saveNotes = (contactId: string, notes: string) => {
    setData((d) => ({
      ...d,
      contacts: d.contacts.map((c) => (c.id === contactId ? { ...c, notes } : c)),
      activity: [log(`Notes updated for ${d.contacts.find((c) => c.id === contactId)?.name ?? "contact"}`, "contact", contactId), ...d.activity].slice(0, 60),
    }));
  };

  const resetAll = () => {
    const fresh: CrmData = { contacts: [], deals: [], tasks: [], activity: [log("Workspace reset — a blank comb, ready for fresh honey", "system")], settings: data.settings };
    setData(fresh);
    setSelectedDealId(null); setSelectedContactId(null);
    toast.success("Demo data reset");
  };

  const loadSample = () => {
    const seeded = seedData();
    setData({ ...seeded, settings: data.settings, activity: [log("Sample data loaded", "system"), ...seeded.activity].slice(0, 60) });
    setSelectedDealId(null); setSelectedContactId(null);
    toast.success("Sample data loaded");
  };

  /* ---------- openers ---------- */
  const openContactForm = (contact?: Contact | null) => { setEditingContact(contact ?? null); setContactFormOpen(true); };
  const openDealForm = (deal?: Deal | null) => { setEditingDeal(deal ?? null); setDealFormOpen(true); };
  const openTaskForm = (task?: Task | null, preset?: { contactId?: string; dealId?: string }) => {
    setEditingTask(task ?? null);
    setTaskPreset(preset ?? {});
    setTaskFormOpen(true);
  };
  const goView = (v: ViewKey) => { setView(v); setMobileOpen(false); };

  /* ---------- palette ---------- */
  const paletteResults = useMemo((): { id: string; label: string; sub: string; kind: string; run: () => void }[] => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return [];
    const out: { id: string; label: string; sub: string; kind: string; run: () => void }[] = [];
    data.contacts.filter((c) => `${c.name} ${c.company} ${c.email}`.toLowerCase().includes(q)).slice(0, 4).forEach((c) =>
      out.push({ id: `c-${c.id}`, label: c.name, sub: `${c.company} · Contact`, kind: "contact", run: () => setSelectedContactId(c.id) }),
    );
    data.deals.filter((d) => d.title.toLowerCase().includes(q)).slice(0, 4).forEach((d) =>
      out.push({ id: `d-${d.id}`, label: d.title, sub: `${d.stage} · ${money(d.value, currency)}`, kind: "deal", run: () => setSelectedDealId(d.id) }),
    );
    data.tasks.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 3).forEach((t) =>
      out.push({ id: `t-${t.id}`, label: t.title, sub: `${t.type} · due ${t.due}`, kind: "task", run: () => setView("tasks") }),
    );
    return out;
  }, [paletteQuery, data, currency]);

  useEffect(() => { setPaletteIndex(0); }, [paletteQuery]);

  const signOut = async () => {
    if (isGuest) {
      setEnteredMode("none");
      setProfileOpen(false);
      toast.success("Guest demo closed — sign in any time to save your own data");
      return;
    }
    try { await logout(); } catch { /* cookie is cleared server-side by the logout mutation */ }
    setEnteredMode("none");
    hydratedFor.current = null;
    setProfileOpen(false);
    toast.success("Signed out — see you soon");
  };

  const enterGuest = () => {
    setEnteredMode("guest");
    toast.success("Guest demo — explore freely, nothing is saved to an account");
  };

  const selectedDeal = data.deals.find((d) => d.id === selectedDealId) ?? null;
  const selectedContact = data.contacts.find((c) => c.id === selectedContactId) ?? null;

  const sidebarBody = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-4 pt-5 pb-4">
        <Logo />
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-[17px] leading-tight font-black tracking-tight text-foreground">BeeSales</p>
            <p className="truncate text-[11px] font-semibold text-muted-foreground">{data.settings.workspace}</p>
          </div>
        )}
      </div>
      <nav className="space-y-1 px-3">
        {NAV.map((n) => {
          const active = view === n.key;
          const badge = n.key === "tasks" ? overdueCount : n.key === "contacts" ? hotCount : 0;
          return (
            <button
              key={n.key}
              onClick={() => goView(n.key)}
              title={collapsed ? n.label : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                active ? "bg-emerald-500 text-emerald-50 shadow-md shadow-emerald-500/25" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                collapsed && "justify-center px-0",
              )}
            >
              <n.icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span className="flex-1 text-left">{n.label}</span>}
              {!collapsed && badge > 0 ? (
                <span className={cn("tabular rounded-full px-2 py-0.5 text-[11px] font-bold", active ? "bg-emerald-950/15 text-emerald-50" : n.key === "tasks" ? "bg-rose-500/15 text-rose-600 dark:text-rose-300" : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300")}>
                  {badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
      {!collapsed && (
        <div className="mx-3 mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-300"><Zap className="h-4 w-4" /> Quick tip</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Press <kbd className="rounded bg-background px-1.5 py-0.5 font-bold ring-1 ring-border">Ctrl K</kbd> anywhere to search contacts, deals and tasks.</p>
        </div>
      )}
      <div className="mt-auto px-3 pb-4">
        <button onClick={() => setCollapsed((c) => !c)} className="hidden w-full items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-xs font-semibold text-muted-foreground transition hover:bg-accent hover:text-foreground lg:flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <><ChevronLeft className="h-4 w-4" /> Collapse</>}
        </button>
      </div>
    </div>
  );

  if (!authChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
          <p className="text-sm font-semibold text-muted-foreground">Opening BeeSales…</p>
        </div>
      </div>
    );
  }
  if (enteredMode === "none") {
    // A live Manus session alone no longer opens the workspace: the user
    // picks "sign in" (OAuth buttons) or the guest demo first.
    return <AuthScreen onGuest={enterGuest} />;
  }
  if (enteredMode === "account" && !authUser) {
    return <AuthScreen onGuest={enterGuest} />;
  }

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 border-r border-border bg-sidebar transition-all duration-300 lg:block", collapsed ? "w-[76px]" : "w-64")}>
        {sidebarBody}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button aria-label="Close menu" className="animate-fade-in absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="animate-drawer-in absolute top-0 left-0 h-full w-72 border-r border-border bg-sidebar shadow-2xl" style={{ animationName: "bs-drawer-in-l" }}>
            <button onClick={() => setMobileOpen(false)} className="absolute top-4 right-3 z-10 rounded-lg p-1.5 text-muted-foreground transition hover:bg-accent" aria-label="Close sidebar"><X className="h-5 w-5" /></button>
            {sidebarBody}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="flex items-center gap-2 px-4 py-3 sm:px-6">
            <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground lg:hidden" aria-label="Open menu"><MenuIcon className="h-5 w-5" /></button>

            <button onClick={() => { setPaletteOpen(true); setPaletteQuery(""); }} className="hidden max-w-md flex-1 items-center gap-2.5 rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm text-muted-foreground shadow-sm transition hover:border-emerald-500/60 sm:flex">
              <Search className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-left">Search contacts, deals, tasks…</span>
              <kbd className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-border">Ctrl K</kbd>
            </button>
            <button onClick={() => { setPaletteOpen(true); setPaletteQuery(""); }} className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent sm:hidden" aria-label="Search"><Search className="h-5 w-5" /></button>

            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <div className="relative" ref={addRef}>
                <button onClick={() => setAddOpen((o) => !o)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-sm font-bold text-emerald-50 shadow-sm transition hover:bg-emerald-400">
                  <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add</span> <ChevronDown className="h-4 w-4" />
                </button>
                <Menu open={addOpen}>
                  <MenuItem onClick={() => { setAddOpen(false); openContactForm(); }}><UserPlus className="h-4 w-4 text-emerald-500" /> New contact</MenuItem>
                  <MenuItem onClick={() => { setAddOpen(false); openDealForm(); }}><Briefcase className="h-4 w-4 text-emerald-500" /> New deal</MenuItem>
                  <MenuItem onClick={() => { setAddOpen(false); openTaskForm(); }}><ListTodo className="h-4 w-4 text-emerald-500" /> New task</MenuItem>
                </Menu>
              </div>

              <button onClick={toggleTheme} className="rounded-xl border border-border bg-card p-2.5 text-muted-foreground shadow-sm transition hover:bg-accent hover:text-foreground" aria-label="Toggle theme">
                {theme === "dark" ? <Sun className="h-5 w-5 text-emerald-500" /> : <Moon className="h-5 w-5 text-emerald-500" />}
              </button>

              <div className="relative" ref={bellRef}>
                <button onClick={() => { setBellOpen((o) => !o); setNotifRead(true); }} className="relative rounded-xl border border-border bg-card p-2.5 text-muted-foreground shadow-sm transition hover:bg-accent hover:text-foreground" aria-label="Notifications">
                  <Bell className="h-5 w-5" />
                  {notifCount > 0 && (
                    <span className="tabular absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white shadow">{notifCount}</span>
                  )}
                </button>
                <Menu open={bellOpen} className="w-80 max-w-[calc(100vw-2rem)]">
                  <p className="px-3 pt-2 pb-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">Notifications</p>
                  {notifications.length === 0 ? (
                    <p className="px-3 py-4 text-sm text-muted-foreground">All quiet in the hive. No overdue tasks or hot leads right now.</p>
                  ) : (
                    <ul className="max-h-80 overflow-y-auto">
                      {notifications.map((n) => (
                        <li key={n.id} className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-sm transition hover:bg-accent">
                          <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", n.kind === "alert" ? "bg-rose-500/12 text-rose-600 dark:text-rose-300" : "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300")}>
                            {n.kind === "alert" ? <Calendar className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
                          </span>
                          <span className="font-medium text-foreground">{n.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="border-t border-border px-3 py-2">
                    <button onClick={() => { setBellOpen(false); goView("tasks"); }} className="text-xs font-bold text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400">Review tasks →</button>
                  </div>
                </Menu>
              </div>

              <div className="relative" ref={profileRef}>
                <button onClick={() => setProfileOpen((o) => !o)} className="flex items-center gap-2 rounded-xl border border-border bg-card py-1.5 pr-2.5 pl-1.5 shadow-sm transition hover:bg-accent">
                  <Avatar name={data.settings.userName} size="sm" />
                  <span className="hidden text-left md:block">
                    <span className="block max-w-28 truncate text-[13px] leading-tight font-bold text-foreground">{data.settings.userName}</span>
                    <span className="block max-w-28 truncate text-[11px] leading-tight text-muted-foreground">{data.settings.userRole}</span>
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-muted-foreground md:block" />
                </button>
                <Menu open={profileOpen} className="w-64">
                  <div className="flex items-center gap-3 px-3 py-2.5">
                    <Avatar name={data.settings.userName} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">{data.settings.userName}</p>
                      <p className="truncate text-xs text-muted-foreground">{data.settings.userRole} · {data.settings.workspace}</p>
                    </div>
                  </div>
                  <div className="my-1 border-t border-border" />
                  <MenuItem onClick={() => { setProfileOpen(false); goView("settings"); }}><SettingsIcon className="h-4 w-4 text-emerald-500" /> Settings</MenuItem>
                  <MenuItem onClick={() => { setProfileOpen(false); toggleTheme?.(); }}>{theme === "dark" ? <Sun className="h-4 w-4 text-emerald-500" /> : <Moon className="h-4 w-4 text-emerald-500" />} {theme === "dark" ? "Light mode" : "Dark mode"}</MenuItem>
                  <MenuItem onClick={() => { setProfileOpen(false); goView("dashboard"); }}><LayoutDashboard className="h-4 w-4 text-emerald-500" /> Dashboard</MenuItem>
                  <div className="my-1 border-t border-border" />
                  <p className="truncate px-3 py-1.5 text-xs text-muted-foreground">{isGuest ? "Guest demo — data stays in this browser only" : `Signed in as ${authUser?.email ?? ""}`}</p>
                  <MenuItem onClick={signOut} danger><LogOut className="h-4 w-4" /> {isGuest ? "Exit guest demo" : "Sign out"}</MenuItem>
                </Menu>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          {isGuest && (
            <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3">
              <Eye className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
              <p className="min-w-0 flex-1 text-sm font-semibold text-emerald-800 dark:text-emerald-100">
                Guest demo for clients — sample data only. Sign in to save your own contacts, deals and tasks to your private workspace.
              </p>
              <button onClick={() => setEnteredMode("none")} className="shrink-0 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-emerald-50 shadow-sm transition hover:bg-emerald-400">
                Sign in
              </button>
            </div>
          )}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">{VIEW_TITLES[view].title}</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">{VIEW_TITLES[view].sub} · {data.settings.workspace}</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 shadow-sm"><TrendingUp className="h-3.5 w-3.5 text-emerald-500" /> {data.contacts.length} contacts</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 shadow-sm"><Briefcase className="h-3.5 w-3.5 text-emerald-500" /> {data.deals.length} deals</span>
              <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 shadow-sm sm:inline-flex"><CircleCheckBig className="h-3.5 w-3.5 text-slate-500" /> {data.tasks.filter((t) => !t.done).length} open tasks</span>
            </div>
          </div>

          {view === "dashboard" && (
            <Dashboard
              data={data}
              onOpenDeal={setSelectedDealId}
              onOpenContact={setSelectedContactId}
              onToggleTask={toggleTask}
              onGoTasks={() => goView("tasks")}
              onGoPipeline={() => goView("pipeline")}
            />
          )}
          {view === "pipeline" && (
            <Pipeline data={data} onMove={moveDeal} onOpenDeal={setSelectedDealId} onAddDeal={() => openDealForm()} />
          )}
          {view === "contacts" && (
            <Contacts
              data={data}
              onOpen={setSelectedContactId}
              onAdd={() => openContactForm()}
              onEdit={(id) => openContactForm(data.contacts.find((c) => c.id === id) ?? null)}
              onDelete={deleteContact}
            />
          )}
          {view === "tasks" && (
            <Tasks
              data={data}
              onToggle={toggleTask}
              onAdd={() => openTaskForm()}
              onEdit={(id) => openTaskForm(data.tasks.find((t) => t.id === id) ?? null)}
              onDelete={deleteTask}
              onOpenContact={setSelectedContactId}
            />
          )}
          {view === "settings" && (
            <SettingsView
              data={data}
              onSaveSettings={(s) => { setData((d) => ({ ...d, settings: s })); toast.success("Settings saved"); }}
              onReset={resetAll}
              onLoadSample={loadSample}
            />
          )}
        </main>

        <footer className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground sm:px-6">
          {isGuest ? "BeeSales Guest Demo · sample data, saved only in this browser · " : "BeeSales · your workspace syncs to your account · "}{dueTodayCount} tasks due today · {hotCount} hot leads warming up
        </footer>
      </div>

      {/* Drawers */}
      <DealDrawer
        deal={selectedDeal}
        data={data}
        onClose={() => setSelectedDealId(null)}
        onSave={saveDeal}
        onDelete={deleteDeal}
        onMove={moveDeal}
        onOpenContact={(id) => { setSelectedDealId(null); setSelectedContactId(id); }}
      />
      <ContactDrawer
        contact={selectedContact}
        data={data}
        onClose={() => setSelectedContactId(null)}
        onEdit={(id) => openContactForm(data.contacts.find((c) => c.id === id) ?? null)}
        onSaveNotes={saveNotes}
        onOpenDeal={(id) => { setSelectedContactId(null); setSelectedDealId(id); }}
        onAddTask={(contactId) => openTaskForm(null, { contactId })}
        onToggleTask={toggleTask}
      />

      {/* Forms */}
      <ContactForm open={contactFormOpen} onClose={() => { setContactFormOpen(false); setEditingContact(null); }} initial={editingContact} onSave={saveContactDraft} />
      <DealForm open={dealFormOpen} onClose={() => { setDealFormOpen(false); setEditingDeal(null); }} initial={editingDeal} contacts={data.contacts} currency={currency} toUsd={toUsd} onSave={saveDealDraft} />
      <TaskForm open={taskFormOpen} onClose={() => { setTaskFormOpen(false); setEditingTask(null); setTaskPreset({}); }} initial={editingTask} contacts={data.contacts} deals={data.deals} presetContactId={taskPreset.contactId} presetDealId={taskPreset.dealId} onSave={saveTaskDraft} />

      {/* Command palette */}
      {paletteOpen && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12dvh]">
          <button aria-label="Close search" className="animate-fade-in absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={() => setPaletteOpen(false)} />
          <div className="animate-pop relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl">
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="h-5 w-5 shrink-0 text-emerald-500" />
              <input
                ref={paletteInputRef}
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setPaletteIndex((i) => Math.min(i + 1, paletteResults.length - 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setPaletteIndex((i) => Math.max(i - 1, 0)); }
                  if (e.key === "Enter" && paletteResults[paletteIndex]) { paletteResults[paletteIndex].run(); setPaletteOpen(false); }
                }}
                placeholder="Search contacts, deals, tasks…"
                className="w-full bg-transparent py-4 text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
              />
              <kbd className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-border">ESC</kbd>
            </div>
            <div className="bs-scroll max-h-[50dvh] overflow-y-auto p-2">
              {paletteQuery.trim() === "" ? (
                <div className="px-3 py-6 text-center">
                  <p className="text-sm font-semibold text-foreground">Start typing to search your hive</p>
                  <p className="mt-1 text-xs text-muted-foreground">Try a contact name, a company, or a deal title.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                    {["Quick actions", "Contacts", "Deals", "Tasks"].map((t) => <span key={t} className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-bold text-muted-foreground ring-1 ring-border">{t}</span>)}
                  </div>
                </div>
              ) : paletteResults.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-muted-foreground">No matches for “{paletteQuery}”. Try a shorter search.</p>
              ) : (
                paletteResults.map((r, i) => (
                  <button
                    key={r.id}
                    onMouseEnter={() => setPaletteIndex(i)}
                    onClick={() => { r.run(); setPaletteOpen(false); }}
                    className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition", i === paletteIndex ? "bg-emerald-500/12" : "hover:bg-accent")}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                      {r.kind === "contact" ? <Users className="h-4 w-4" /> : r.kind === "deal" ? <Briefcase className="h-4 w-4" /> : <ListTodo className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-foreground">{r.label}</span>
                      <span className="block truncate text-xs text-muted-foreground">{r.sub}</span>
                    </span>
                    <span className="shrink-0 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">{r.kind}</span>
                  </button>
                ))
              )}
            </div>
            <div className="flex items-center gap-4 border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground">
              <span><kbd className="font-bold">↑↓</kbd> navigate</span>
              <span><kbd className="font-bold">↵</kbd> open</span>
              <span className="ml-auto inline-flex items-center gap-1"><Building2 className="h-3 w-3" /> {data.settings.workspace}</span>
            </div>
          </div>
        </div>
      )}

      {/* Recent activity quick view (hidden helper for a11y) */}
      <span className="sr-only">Last activity: {data.activity[0] ? `${data.activity[0].text} ${relTime(data.activity[0].at)}` : "none"}</span>
      <span className="hidden"><Trash2 /> <Phone /></span>
    </div>
  );
}

export function BeeSalesApp() {
  return <Shell />;
}

// Re-exported helpers used by tests / single-file parity checks
export { money };
export type { ReactNode as _ReactNode };
