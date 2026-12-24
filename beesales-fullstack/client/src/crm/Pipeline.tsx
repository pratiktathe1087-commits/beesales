import { Briefcase, Calendar, ChevronDown, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { STAGES, STAGE_META, fmtDate, money, moneyFull } from "./constants";
import type { CrmData, Deal, Stage } from "./types";
import { Avatar, Drawer, DrawerHead } from "./ui";
import { cn } from "@/lib/utils";

export function Pipeline({ data, onMove, onOpenDeal, onAddDeal }: {
  data: CrmData;
  onMove: (dealId: string, stage: Stage) => void;
  onOpenDeal: (id: string) => void;
  onAddDeal: () => void;
}) {
  const currency = data.settings.currency;
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<Stage | null>(null);
  const contactOf = (id: string) => data.contacts.find((c) => c.id === id);

  return (
    <div className="animate-fade-up">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Drag cards between stages — or use the dropdown on any card. Totals update live.</p>
        <button onClick={onAddDeal} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-bold text-emerald-50 shadow-sm transition hover:bg-emerald-400">
          <Plus className="h-4 w-4" /> New deal
        </button>
      </div>
      <div className="bs-scroll flex gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const deals = data.deals.filter((d) => d.stage === stage);
          const total = deals.reduce((s, d) => s + d.value, 0);
          const isOver = overStage === stage;
          return (
            <section
              key={stage}
              onDragOver={(e) => { e.preventDefault(); setOverStage(stage); }}
              onDragLeave={() => setOverStage((s) => (s === stage ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || dragId;
                setOverStage(null);
                setDragId(null);
                if (id) onMove(id, stage);
              }}
              className={cn("flex w-[290px] shrink-0 flex-col rounded-xl border bg-muted/30 transition", isOver ? "border-emerald-500/70 bg-emerald-500/5 ring-2 ring-emerald-500/30" : "border-border")}
            >
              <header className="flex items-center justify-between px-4 pt-4 pb-3">
                <div className="flex items-center gap-2">
                  <span className={cn("h-2.5 w-2.5 rounded-full", STAGE_META[stage].dot)} />
                  <h3 className="text-sm font-bold text-foreground">{stage}</h3>
                  <span className="rounded-full bg-background px-2 py-0.5 text-[11px] font-bold text-muted-foreground ring-1 ring-border">{deals.length}</span>
                </div>
                <span className="tabular text-sm font-bold text-foreground">{money(total, currency)}</span>
              </header>
              <div className="bs-scroll flex min-h-24 flex-1 flex-col gap-2.5 overflow-y-auto px-3 pb-3">
                {deals.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border px-3 py-8 text-center text-xs font-medium text-muted-foreground">
                    Drop deals here
                  </div>
                ) : (
                  deals.map((deal) => {
                    const contact = contactOf(deal.contactId);
                    const dragging = dragId === deal.id;
                    return (
                      <article
                        key={deal.id}
                        draggable
                        onDragStart={(e) => { setDragId(deal.id); e.dataTransfer.setData("text/plain", deal.id); e.dataTransfer.effectAllowed = "move"; }}
                        onDragEnd={() => { setDragId(null); setOverStage(null); }}
                        onClick={() => onOpenDeal(deal.id)}
                        className={cn("group cursor-pointer rounded-xl border border-border bg-card p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-md", dragging && "opacity-40")}
                      >
                        <div className="flex items-start gap-2">
                          <GripVertical className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50 transition group-hover:text-muted-foreground" />
                          <div className="min-w-0 flex-1">
                            <h4 className="truncate text-sm font-bold text-foreground">{deal.title}</h4>
                            {contact ? (
                              <p className="truncate text-xs text-muted-foreground">{contact.name} · {contact.company}</p>
                            ) : (
                              <p className="text-xs text-muted-foreground italic">No contact linked</p>
                            )}
                          </div>
                          <span className="tabular shrink-0 text-sm font-extrabold text-foreground">{money(deal.value, currency)}</span>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                            <Calendar className="h-3 w-3" /> {fmtDate(deal.closeDate)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Avatar name={deal.owner} size="sm" />
                            <div className="relative">
                              <select
                                aria-label="Move deal stage"
                                value={deal.stage}
                                onChange={(e) => onMove(deal.id, e.target.value as Stage)}
                                className="appearance-none rounded-md bg-muted/60 py-1 pr-6 pl-2 text-[11px] font-bold text-foreground ring-1 ring-border transition outline-none hover:bg-muted focus:ring-emerald-500/50"
                              >
                                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                              </select>
                              <ChevronDown className="pointer-events-none absolute top-1/2 right-1.5 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function DealDrawer({ deal, data, onClose, onSave, onDelete, onMove, onOpenContact }: {
  deal: Deal | null;
  data: CrmData;
  onClose: () => void;
  onSave: (d: Deal) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, stage: Stage) => void;
  onOpenContact: (id: string) => void;
}) {
  const currency = data.settings.currency;
  const contact = deal ? data.contacts.find((c) => c.id === deal.contactId) : undefined;
  const [editing, setEditing] = useState(false);
  const [valueStr, setValueStr] = useState("");
  const [closeDate, setCloseDate] = useState("");
  const [owner, setOwner] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);

  const startEdit = () => {
    if (!deal) return;
    const rate = currency === "EUR" ? 0.92 : currency === "INR" ? 83.5 : 1;
    setValueStr(String(Math.round(deal.value * rate)));
    setCloseDate(deal.closeDate);
    setOwner(deal.owner);
    setNotes(deal.notes);
    setConfirmDel(false);
    setEditing(true);
  };

  const save = () => {
    if (!deal) return;
    const rate = currency === "EUR" ? 0.92 : currency === "INR" ? 83.5 : 1;
    const v = Number(valueStr.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(v) || v <= 0) { toast.error("Enter a value greater than 0"); return; }
    onSave({ ...deal, value: Math.round(v / rate), closeDate: closeDate || deal.closeDate, owner, notes });
    setEditing(false);
  };

  return (
    <Drawer open={!!deal} onClose={() => { setEditing(false); onClose(); }}>
      {deal ? (
        <>
          <DrawerHead title={deal.title} subtitle={contact ? `${contact.name} · ${contact.company}` : "Deal details"} onClose={() => { setEditing(false); onClose(); }} />
          <div className="bs-scroll flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-background/60 p-4">
                <p className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">Deal value</p>
                <p className="tabular mt-1 text-xl font-extrabold text-foreground">{moneyFull(deal.value, currency)}</p>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-4">
                <p className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">Expected close</p>
                <p className="mt-1 text-sm font-bold text-foreground">{fmtDate(deal.closeDate)}</p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Stage</p>
              <div className="flex flex-wrap gap-1.5">
                {STAGES.map((s) => (
                  <button
                    key={s}
                    onClick={() => onMove(deal.id, s)}
                    className={cn("rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition", deal.stage === s ? STAGE_META[s].badge + " shadow-sm" : "bg-transparent text-muted-foreground ring-border hover:text-foreground")}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {contact ? (
              <div>
                <p className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Linked contact</p>
                <button onClick={() => onOpenContact(contact.id)} className="flex w-full items-center gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-left transition hover:border-emerald-500/50">
                  <Avatar name={contact.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-foreground">{contact.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{contact.company} · {contact.email}</span>
                  </span>
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            ) : null}

            {editing ? (
              <div className="space-y-4 rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-bold tracking-wide text-muted-foreground uppercase">Value</span>
                    <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30" inputMode="decimal" value={valueStr} onChange={(e) => setValueStr(e.target.value)} />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-bold tracking-wide text-muted-foreground uppercase">Close date</span>
                    <input type="date" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} />
                  </label>
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-bold tracking-wide text-muted-foreground uppercase">Owner</span>
                  <select className="w-full appearance-none rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30" value={owner} onChange={(e) => setOwner(e.target.value)}>
                    {["Ava Chen", "Marcus Webb", "Priya Nair", "Leo Fischer"].map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-bold tracking-wide text-muted-foreground uppercase">Notes</span>
                  <textarea className="min-h-24 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </label>
                <div className="flex justify-end gap-2">
                  <button onClick={() => setEditing(false)} className="rounded-lg border border-border px-3.5 py-2 text-sm font-semibold transition hover:bg-accent">Cancel</button>
                  <button onClick={save} className="rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-bold text-emerald-50 transition hover:bg-emerald-400">Save deal</button>
                </div>
              </div>
            ) : (
              <div>
                <p className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Notes</p>
                <p className="rounded-xl border border-border bg-background/60 p-4 text-sm leading-relaxed text-foreground">{deal.notes || "No notes yet — add context while you edit."}</p>
                <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <Avatar name={deal.owner} size="sm" /> Owned by <span className="font-semibold text-foreground">{deal.owner}</span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              {!editing ? (
                <button onClick={startEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-bold text-emerald-50 transition hover:bg-emerald-400">
                  <Pencil className="h-4 w-4" /> Edit deal
                </button>
              ) : null}
              {confirmDel ? (
                <>
                  <span className="text-sm font-semibold text-rose-600 dark:text-rose-300">Delete this deal?</span>
                  <button onClick={() => onDelete(deal.id)} className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-rose-500">Yes, delete</button>
                  <button onClick={() => setConfirmDel(false)} className="rounded-lg border border-border px-3 py-2 text-sm font-semibold transition hover:bg-accent">Keep</button>
                </>
              ) : (
                <button onClick={() => setConfirmDel(true)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-300">
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              )}
            </div>
          </div>
        </>
      ) : null}
    </Drawer>
  );
}
