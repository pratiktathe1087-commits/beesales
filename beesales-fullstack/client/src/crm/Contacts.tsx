import { ArrowUpDown, Briefcase, Building2, Calendar, CircleCheckBig, Download, Mail, Pencil, Phone, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { LEAD_STATUSES, STAGE_META, fmtDate, money, relTime } from "./constants";
import type { CrmData, LeadStatus } from "./types";
import { Avatar, Drawer, DrawerHead, StatusBadge } from "./ui";
import { cn } from "@/lib/utils";

type SortKey = "name" | "company" | "status" | "value" | "last";
type StatusFilter = "All" | LeadStatus;

const FILTERS: StatusFilter[] = ["All", ...LEAD_STATUSES];

export function Contacts({ data, onOpen, onAdd, onEdit, onDelete }: {
  data: CrmData;
  onOpen: (id: string) => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const currency = data.settings.currency;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("All");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const valueOf = (contactId: string) => data.deals.filter((d) => d.contactId === contactId).reduce((s, d) => s + d.value, 0);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = data.contacts.filter((c) => {
      if (filter !== "All" && c.status !== filter) return false;
      if (!q) return true;
      return [c.name, c.company, c.email, c.phone].join(" ").toLowerCase().includes(q);
    });
    const dir = sortDir;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "name": return a.name.localeCompare(b.name) * dir;
        case "company": return a.company.localeCompare(b.company) * dir;
        case "status": return a.status.localeCompare(b.status) * dir;
        case "value": return (valueOf(a.id) - valueOf(b.id)) * dir;
        case "last": return a.lastContacted.localeCompare(b.lastContacted) * dir;
        default: return 0;
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.contacts, data.deals, query, filter, sortKey, sortDir]);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir((d) => (d === 1 ? -1 : 1));
    else { setSortKey(k); setSortDir(1); }
  };

  const exportCsv = () => {
    // Neutralise spreadsheet formula injection (=, +, -, @ at cell start).
    const esc = (v: string) => `"${/^\s*[=+\-@\t\r]/.test(v) ? "'" : ""}${v.replace(/"/g, '""')}"`;
    const head = ["Name", "Company", "Email", "Phone", "Status", "Deal Value (USD)", "Last Contacted", "Owner"];
    const lines = rows.map((c) => [c.name, c.company, c.email, c.phone, c.status, String(valueOf(c.id)), c.lastContacted, c.owner].map(esc).join(","));
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "beesales-contacts.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Defer revoke: revoking synchronously can cancel the download in some browsers.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`Exported ${rows.length} contacts to CSV`);
  };

  const Th = ({ label, k, className }: { label: string; k: SortKey; className?: string }) => (
    <th className={cn("px-4 py-3 text-left", className)}>
      <button onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wider text-muted-foreground uppercase transition hover:text-foreground">
        {label}
        <ArrowUpDown className={cn("h-3 w-3", sortKey === k ? "text-emerald-500" : "opacity-50")} />
      </button>
    </th>
  );

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, company, email…" className="w-full rounded-lg border border-input bg-card py-2 pr-3 pl-9 text-sm shadow-sm transition outline-none placeholder:text-muted-foreground/70 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30" />
        </div>
        <div className="bs-scroll flex gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ring-1 transition", filter === f ? "bg-emerald-500 text-emerald-50 ring-emerald-500 shadow-sm" : "bg-card text-muted-foreground ring-border hover:text-foreground")}
            >
              {f}
              <span className="tabular ml-1.5 opacity-70">{f === "All" ? data.contacts.length : data.contacts.filter((c) => c.status === f).length}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          <button onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-semibold shadow-sm transition hover:bg-accent">
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button onClick={onAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-bold text-emerald-50 shadow-sm transition hover:bg-emerald-400">
            <Plus className="h-4 w-4" /> Add contact
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="bs-scroll overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-b border-border bg-muted/40">
              <tr>
                <Th label="Name" k="name" />
                <Th label="Company" k="company" />
                <th className="px-4 py-3 text-left text-[11px] font-bold tracking-wider text-muted-foreground uppercase">Email · Phone</th>
                <Th label="Status" k="status" />
                <Th label="Deal Value" k="value" />
                <Th label="Last Contacted" k="last" />
                <th className="px-4 py-3 text-right text-[11px] font-bold tracking-wider text-muted-foreground uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">No contacts match your search. Try a different filter — or add someone new.</td></tr>
              ) : rows.map((c) => (
                <tr key={c.id} onClick={() => onOpen(c.id)} className="cursor-pointer transition hover:bg-emerald-600/5">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      <Avatar name={c.name} />
                      <span className="font-bold text-foreground">{c.name}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">{c.company}</td>
                  <td className="px-4 py-3">
                    <span className="block text-foreground">{c.email || "—"}</span>
                    <span className="tabular block text-xs text-muted-foreground">{c.phone || "—"}</span>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="tabular px-4 py-3 font-bold text-foreground">{money(valueOf(c.id), currency)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(c.lastContacted)}</td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => onEdit(c.id)} aria-label={`Edit ${c.name}`} className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"><Pencil className="h-4 w-4" /></button>
                      {confirmId === c.id ? (
                        <span className="inline-flex items-center gap-1">
                          <button onClick={() => { onDelete(c.id); setConfirmId(null); }} className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-500">Delete?</button>
                          <button onClick={() => setConfirmId(null)} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-accent">Keep</button>
                        </span>
                      ) : (
                        <button onClick={() => setConfirmId(c.id)} aria-label={`Delete ${c.name}`} className="rounded-lg p-2 text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
          Showing <span className="font-bold text-foreground">{rows.length}</span> of {data.contacts.length} contacts · click a row for the full profile
        </div>
      </div>
    </div>
  );
}

export function ContactDrawer({ contact, data, onClose, onEdit, onSaveNotes, onOpenDeal, onAddTask, onToggleTask }: {
  contact: (CrmData["contacts"][number]) | null;
  data: CrmData;
  onClose: () => void;
  onEdit: (id: string) => void;
  onSaveNotes: (id: string, notes: string) => void;
  onOpenDeal: (id: string) => void;
  onAddTask: (contactId: string) => void;
  onToggleTask: (id: string) => void;
}) {
  const currency = data.settings.currency;
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  // A draft belongs to one contact: switching contacts must not carry it over.
  useEffect(() => { setNotesDraft(null); }, [contact?.id]);

  const deals = contact ? data.deals.filter((d) => d.contactId === contact.id) : [];
  const tasks = contact ? data.tasks.filter((t) => t.contactId === contact.id) : [];
  const timeline = contact ? data.activity.filter((a) => a.refId === contact.id || deals.some((d) => d.id === a.refId)).slice(0, 8) : [];
  const total = deals.reduce((s, d) => s + d.value, 0);

  return (
    <Drawer open={!!contact} onClose={onClose}>
      {contact ? (
        <>
          <DrawerHead title={contact.name} subtitle={`${contact.company} · ${contact.status}`} onClose={onClose} />
          <div className="bs-scroll flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div className="flex items-center gap-4">
              <Avatar name={contact.name} size="lg" />
              <div className="min-w-0">
                <StatusBadge status={contact.status} />
                <p className="mt-2 flex items-center gap-1.5 truncate text-sm text-muted-foreground"><Building2 className="h-4 w-4 shrink-0" /> {contact.company}</p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted-foreground"><Avatar name={contact.owner} size="sm" /> Owned by {contact.owner}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <a href={`mailto:${contact.email}`} className="flex items-center gap-2.5 rounded-xl border border-border bg-background/60 p-3.5 transition hover:border-emerald-500/50">
                <Mail className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="min-w-0"><span className="block text-[10px] font-bold tracking-wide text-muted-foreground uppercase">Email</span><span className="block truncate text-sm font-semibold text-foreground">{contact.email || "—"}</span></span>
              </a>
              <a href={`tel:${contact.phone}`} className="flex items-center gap-2.5 rounded-xl border border-border bg-background/60 p-3.5 transition hover:border-emerald-500/50">
                <Phone className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="min-w-0"><span className="block text-[10px] font-bold tracking-wide text-muted-foreground uppercase">Phone</span><span className="tabular block truncate text-sm font-semibold text-foreground">{contact.phone || "—"}</span></span>
              </a>
              <div className="rounded-xl border border-border bg-background/60 p-3.5">
                <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">Total deal value</p>
                <p className="tabular mt-0.5 text-base font-extrabold text-foreground">{money(total, currency)}</p>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3.5">
                <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">Last contacted</p>
                <p className="mt-0.5 text-sm font-bold text-foreground">{fmtDate(contact.lastContacted)}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <button onClick={() => onEdit(contact.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-bold text-emerald-50 transition hover:bg-emerald-400"><Pencil className="h-4 w-4" /> Edit contact</button>
              <button onClick={() => onAddTask(contact.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-semibold transition hover:bg-accent"><Plus className="h-4 w-4" /> Add task</button>
            </div>

            <section>
              <h4 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Linked deals</h4>
              {deals.length === 0 ? <p className="text-sm text-muted-foreground">No deals yet for this contact.</p> : (
                <ul className="space-y-2">
                  {deals.map((d) => (
                    <li key={d.id}>
                      <button onClick={() => onOpenDeal(d.id)} className="flex w-full items-center gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-left transition hover:border-emerald-500/50">
                        <Briefcase className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-foreground">{d.title}</span>
                          <span className="block text-xs text-muted-foreground">Closes {fmtDate(d.closeDate)}</span>
                        </span>
                        <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1", STAGE_META[d.stage].badge)}>{d.stage}</span>
                        <span className="tabular text-sm font-extrabold text-foreground">{money(d.value, currency)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h4 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Follow-ups</h4>
              {tasks.length === 0 ? <p className="text-sm text-muted-foreground">No tasks linked yet.</p> : (
                <ul className="space-y-2">
                  {tasks.map((t) => (
                    <li key={t.id} className="flex items-center gap-2.5 rounded-xl border border-border bg-background/60 p-3">
                      <button onClick={() => onToggleTask(t.id)} aria-label="Toggle task" className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition", t.done ? "border-emerald-500 bg-emerald-500 text-emerald-50" : "border-muted-foreground/40 hover:border-emerald-500")}>
                        {t.done ? <CircleCheckBig className="h-3.5 w-3.5" /> : null}
                      </button>
                      <span className={cn("task-title min-w-0 flex-1 truncate text-sm font-medium", t.done && "done text-muted-foreground")}>{t.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{fmtDate(t.due)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h4 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Notes</h4>
              {notesDraft === null ? (
                <>
                  <p className="rounded-xl border border-border bg-background/60 p-4 text-sm leading-relaxed text-foreground">{contact.notes || "No notes yet."}</p>
                  <button onClick={() => setNotesDraft(contact.notes)} className="mt-2 text-xs font-bold text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400">Edit notes</button>
                </>
              ) : (
                <div className="space-y-2">
                  <textarea value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} className="min-h-28 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30" />
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setNotesDraft(null)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold transition hover:bg-accent">Cancel</button>
                    <button onClick={() => { onSaveNotes(contact.id, notesDraft); setNotesDraft(null); toast.success("Notes saved"); }} className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-emerald-50 transition hover:bg-emerald-400">Save notes</button>
                  </div>
                </div>
              )}
            </section>

            <section>
              <h4 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Activity timeline</h4>
              {timeline.length === 0 ? <p className="text-sm text-muted-foreground">No recent activity with this contact.</p> : (
                <ul className="relative space-y-3 border-l-2 border-border pl-5">
                  {timeline.map((a) => (
                    <li key={a.id} className="relative">
                      <span className="absolute top-1 -left-[27px] h-3 w-3 rounded-full bg-emerald-500 ring-4 ring-card" />
                      <p className="text-sm font-medium text-foreground">{a.text}</p>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground"><Calendar className="h-3 w-3" /> {relTime(a.at)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : null}
    </Drawer>
  );
}
