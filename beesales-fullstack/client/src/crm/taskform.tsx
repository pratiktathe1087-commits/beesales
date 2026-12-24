import { useEffect, useState } from "react";
import { todayISO } from "./constants";
import type { Contact, Deal, Priority, Task, TaskType } from "./types";
import { Field, Modal, inputCls, selectCls } from "./ui";

export interface TaskDraft {
  title: string;
  type: TaskType;
  contactId: string;
  dealId?: string;
  due: string;
  priority: Priority;
}

const TYPES: { value: TaskType; label: string }[] = [
  { value: "Call", label: "Call" },
  { value: "Email", label: "Email" },
  { value: "Meeting", label: "Meeting" },
];

export function TaskForm({
  open, onClose, initial, contacts, deals, presetContactId, presetDealId, onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Task | null;
  contacts: Contact[];
  deals: Deal[];
  presetContactId?: string;
  presetDealId?: string;
  onSave: (d: TaskDraft) => void;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<TaskType>("Call");
  const [contactId, setContactId] = useState("");
  const [dealId, setDealId] = useState("");
  const [due, setDue] = useState(todayISO());
  const [priority, setPriority] = useState<Priority>("Medium");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? "");
    setType(initial?.type ?? "Call");
    setContactId(initial?.contactId ?? presetContactId ?? contacts[0]?.id ?? "");
    setDealId(initial?.dealId ?? presetDealId ?? "");
    setDue(initial?.due ?? todayISO());
    setPriority(initial?.priority ?? "Medium");
    setErr("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial, presetContactId, presetDealId]);

  const contactDeals = deals.filter((d) => d.contactId === contactId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setErr("Give the task a title.");
    if (!contactId) return setErr("Link the task to a contact.");
    onSave({ title: title.trim(), type, contactId, dealId: dealId || undefined, due: due || todayISO(), priority });
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit task" : "Add task"} subtitle="Never let a follow-up slip through the comb.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Task title *"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Call back about the proposal" autoFocus /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <div className="flex gap-1 rounded-lg border border-input bg-muted/40 p-1">
              {TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={type === t.value ? "flex-1 rounded-md bg-emerald-500 px-2 py-1.5 text-xs font-bold text-emerald-50 shadow-sm transition" : "flex-1 rounded-md px-2 py-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground"}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Priority">
            <select className={selectCls} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </Field>
          <Field label="Contact *">
            <select className={selectCls} value={contactId} onChange={(e) => { setContactId(e.target.value); setDealId(""); }}>
              {contacts.length === 0 ? <option value="">No contacts yet</option> : contacts.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.company}</option>)}
            </select>
          </Field>
          <Field label="Linked deal (optional)">
            <select className={selectCls} value={dealId} onChange={(e) => setDealId(e.target.value)}>
              <option value="">None</option>
              {contactDeals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </Field>
          <Field label="Due date"><input className={inputCls} type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        </div>
        {err ? <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-300">{err}</p> : null}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold transition hover:bg-accent">Cancel</button>
          <button type="submit" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-emerald-50 shadow-sm transition hover:bg-emerald-400">{initial ? "Save changes" : "Add task"}</button>
        </div>
      </form>
    </Modal>
  );
}
