import { Calendar, CircleAlert, CircleCheckBig, ListChecks, Mail, Pencil, Phone, Plus, Trash2, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { fmtDate, todayISO } from "./constants";
import type { CrmData, Priority, TaskType } from "./types";
import { Avatar } from "./ui";
import { cn } from "@/lib/utils";

type Filter = "All" | "Pending" | "Completed" | "Overdue";

const FILTERS: Filter[] = ["All", "Pending", "Completed", "Overdue"];

export const PRIORITY_BADGE: Record<Priority, string> = {
  High: "bg-rose-500/10 text-rose-600 ring-rose-500/25 dark:text-rose-300",
  Medium: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300",
  Low: "bg-slate-500/10 text-slate-600 ring-slate-500/25 dark:text-slate-300",
};

const TYPE_ICON: Record<TaskType, typeof Phone> = { Call: Phone, Email: Mail, Meeting: Users };

export function Tasks({ data, onToggle, onAdd, onEdit, onDelete, onOpenContact }: {
  data: CrmData;
  onToggle: (id: string) => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenContact: (id: string) => void;
}) {
  const today = todayISO();
  const [filter, setFilter] = useState<Filter>("All");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const counts = useMemo(() => ({
    All: data.tasks.length,
    Pending: data.tasks.filter((t) => !t.done).length,
    Completed: data.tasks.filter((t) => t.done).length,
    Overdue: data.tasks.filter((t) => !t.done && t.due < today).length,
  }), [data.tasks, today]);

  const rows = useMemo(() => {
    const filtered = data.tasks.filter((t) => {
      if (filter === "Pending") return !t.done;
      if (filter === "Completed") return t.done;
      if (filter === "Overdue") return !t.done && t.due < today;
      return true;
    });
    const rank = (t: (typeof data.tasks)[number]) => (t.done ? 2 : t.due < today ? 0 : 1);
    return [...filtered].sort((a, b) => rank(a) - rank(b) || a.due.localeCompare(b.due));
  }, [data.tasks, filter, today]);

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ring-1 transition", filter === f ? "bg-emerald-500 text-emerald-50 ring-emerald-500 shadow-sm" : "bg-card text-muted-foreground ring-border hover:text-foreground")}
            >
              {f}
              <span className="tabular ml-1.5 opacity-70">{counts[f]}</span>
            </button>
          ))}
        </div>
        <button onClick={onAdd} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-bold text-emerald-50 shadow-sm transition hover:bg-emerald-400">
          <Plus className="h-4 w-4" /> Add task
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <ListChecks className="h-8 w-8 text-muted-foreground/50" />
            <p className="font-semibold text-foreground">Nothing here</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {filter === "Completed" ? "No completed tasks yet — tick one off and it will land here." : filter === "Overdue" ? "No overdue tasks. The hive is on schedule." : "Add your first follow-up and BeeSales will keep it humming."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/70">
            {rows.map((t) => {
              const contact = data.contacts.find((c) => c.id === t.contactId);
              const deal = t.dealId ? data.deals.find((d) => d.id === t.dealId) : undefined;
              const overdue = !t.done && t.due < today;
              const dueToday = !t.done && t.due === today;
              const Icon = TYPE_ICON[t.type];
              return (
                <li key={t.id} className={cn("flex items-center gap-3 px-4 py-3.5 transition hover:bg-emerald-600/5", t.done && "opacity-70")}>
                  <button
                    onClick={() => onToggle(t.id)}
                    aria-label={t.done ? "Mark pending" : "Mark complete"}
                    className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition", t.done ? "border-emerald-500 bg-emerald-500 text-emerald-50" : "border-muted-foreground/40 hover:border-emerald-500 hover:bg-emerald-600/10")}
                  >
                    {t.done ? <CircleCheckBig className="h-4 w-4" /> : null}
                  </button>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn("task-title truncate text-sm font-bold text-foreground", t.done && "done")}>{t.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {contact ? `${contact.name} · ${contact.company}` : "Unassigned"}
                      {deal ? ` · ${deal.title}` : ""}
                    </p>
                  </div>
                  <span className={cn("hidden shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 sm:inline-flex", PRIORITY_BADGE[t.priority])}>{t.priority}</span>
                  <span className={cn("hidden shrink-0 items-center gap-1 text-xs font-medium md:inline-flex", overdue ? "text-rose-600 dark:text-rose-300" : dueToday ? "font-bold text-emerald-600 dark:text-emerald-300" : "text-muted-foreground")}>
                    {overdue ? <CircleAlert className="h-3.5 w-3.5" /> : <Calendar className="h-3.5 w-3.5" />}
                    {overdue ? `Overdue · ${fmtDate(t.due)}` : dueToday ? "Due today" : fmtDate(t.due)}
                  </span>
                  {contact ? (
                    <button onClick={() => onOpenContact(contact.id)} className="shrink-0 transition hover:opacity-80" aria-label={`Open ${contact.name}`}>
                      <Avatar name={contact.name} size="sm" />
                    </button>
                  ) : null}
                  <span className="flex shrink-0 items-center gap-1">
                    <button onClick={() => onEdit(t.id)} aria-label="Edit task" className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"><Pencil className="h-4 w-4" /></button>
                    {confirmId === t.id ? (
                      <>
                        <button onClick={() => { onDelete(t.id); setConfirmId(null); }} className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-500">Delete?</button>
                        <button onClick={() => setConfirmId(null)} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-accent">Keep</button>
                      </>
                    ) : (
                      <button onClick={() => setConfirmId(t.id)} aria-label="Delete task" className="rounded-lg p-2 text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
