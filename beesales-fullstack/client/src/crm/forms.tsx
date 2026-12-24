import { useEffect, useState } from "react";
import { LEAD_STATUSES, OWNERS, STAGES, todayISO } from "./constants";
import type { Contact, CurrencyCode, Deal, LeadStatus, Stage } from "./types";
import { Field, Modal, inputCls, selectCls } from "./ui";
import { cn } from "@/lib/utils";

export interface ContactDraft {
  name: string;
  company: string;
  email: string;
  phone: string;
  status: LeadStatus;
  owner: string;
  notes: string;
}

export function ContactForm({ open, onClose, initial, onSave }: { open: boolean; onClose: () => void; initial?: Contact | null; onSave: (d: ContactDraft) => void }) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<LeadStatus>("Prospect");
  const [owner, setOwner] = useState(OWNERS[0]);
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? "");
    setCompany(initial?.company ?? "");
    setEmail(initial?.email ?? "");
    setPhone(initial?.phone ?? "");
    setStatus(initial?.status ?? "Prospect");
    setOwner(initial?.owner ?? OWNERS[0]);
    setNotes(initial?.notes ?? "");
    setErr("");
  }, [open, initial]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr("Name is required.");
    if (!company.trim()) return setErr("Company is required.");
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setErr("Please enter a valid email address.");
    onSave({ name: name.trim(), company: company.trim(), email: email.trim(), phone: phone.trim(), status, owner, notes: notes.trim() });
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit contact" : "Add contact"} subtitle="A happy hive starts with a good contact.">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name *"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Jordan Ellis" autoFocus /></Field>
          <Field label="Company *"><input className={inputCls} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Inc." /></Field>
          <Field label="Email"><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jordan@acme.com" /></Field>
          <Field label="Phone"><input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 010-2030" /></Field>
          <Field label="Lead status">
            <select className={selectCls} value={status} onChange={(e) => setStatus(e.target.value as LeadStatus)}>
              {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Owner">
            <select className={selectCls} value={owner} onChange={(e) => setOwner(e.target.value)}>
              {OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Notes">
          <textarea className={cn(inputCls, "min-h-24 resize-y")} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything worth remembering about this contact…" />
        </Field>
        {err ? <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-300">{err}</p> : null}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold transition hover:bg-accent">Cancel</button>
          <button type="submit" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-emerald-50 shadow-sm transition hover:bg-emerald-400">{initial ? "Save changes" : "Add contact"}</button>
        </div>
      </form>
    </Modal>
  );
}

export interface DealDraft {
  title: string;
  contactId: string;
  value: number; // entered in the display currency
  stage: Stage;
  closeDate: string;
  owner: string;
  notes: string;
}

export function DealForm({
  open, onClose, initial, contacts, currency, toUsd, onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Deal | null;
  contacts: Contact[];
  currency: CurrencyCode;
  toUsd: (v: number) => number;
  onSave: (d: DealDraft) => void;
}) {
  const [title, setTitle] = useState("");
  const [contactId, setContactId] = useState("");
  const [valueStr, setValueStr] = useState("");
  const [stage, setStage] = useState<Stage>("Lead");
  const [closeDate, setCloseDate] = useState(todayISO());
  const [owner, setOwner] = useState(OWNERS[0]);
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");
  const sym = currency === "EUR" ? "€" : currency === "INR" ? "₹" : "$";

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? "");
    setContactId(initial?.contactId ?? contacts[0]?.id ?? "");
    setValueStr(initial ? String(Math.round(initial.value * (currency === "EUR" ? 0.92 : currency === "INR" ? 83.5 : 1))) : "");
    setStage(initial?.stage ?? "Lead");
    setCloseDate(initial?.closeDate ?? todayISO());
    setOwner(initial?.owner ?? OWNERS[0]);
    setNotes(initial?.notes ?? "");
    setErr("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setErr("Deal title is required.");
    if (!contactId) return setErr("Pick a contact for this deal.");
    const v = Number(valueStr.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(v) || v <= 0) return setErr("Enter a deal value greater than 0.");
    onSave({ title: title.trim(), contactId, value: Math.round(toUsd(v)), stage, closeDate: closeDate || todayISO(), owner, notes: notes.trim() });
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit deal" : "Add deal"} subtitle="Track it from first buzz to closed won.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Deal title *"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Acme — Platform Rollout" autoFocus /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact *">
            <select className={selectCls} value={contactId} onChange={(e) => setContactId(e.target.value)}>
              {contacts.length === 0 ? <option value="">No contacts yet</option> : contacts.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.company}</option>)}
            </select>
          </Field>
          <Field label={`Value (${sym}) *`}><input className={inputCls} inputMode="decimal" value={valueStr} onChange={(e) => setValueStr(e.target.value)} placeholder="25000" /></Field>
          <Field label="Stage">
            <select className={selectCls} value={stage} onChange={(e) => setStage(e.target.value as Stage)}>
              {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Expected close date"><input className={inputCls} type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} /></Field>
          <Field label="Owner">
            <select className={selectCls} value={owner} onChange={(e) => setOwner(e.target.value)}>
              {OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Notes">
          <textarea className={cn(inputCls, "min-h-24 resize-y")} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Key details, risks, next steps…" />
        </Field>
        {err ? <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-300">{err}</p> : null}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold transition hover:bg-accent">Cancel</button>
          <button type="submit" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-emerald-50 shadow-sm transition hover:bg-emerald-400">{initial ? "Save changes" : "Add deal"}</button>
        </div>
      </form>
    </Modal>
  );
}
