export type Stage = "Lead" | "Contacted" | "Proposal" | "Negotiation" | "Closed Won";
export type LeadStatus = "Hot Lead" | "Customer" | "Prospect" | "Churned";
export type Priority = "High" | "Medium" | "Low";
export type TaskType = "Call" | "Email" | "Meeting";
export type CurrencyCode = "USD" | "EUR" | "INR";
export type ViewKey = "dashboard" | "pipeline" | "contacts" | "tasks" | "settings";
export type ActivityKind = "contact" | "deal" | "task" | "system";

export interface Contact {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: LeadStatus;
  lastContacted: string; // yyyy-mm-dd
  notes: string;
  owner: string;
}

export interface Deal {
  id: string;
  title: string;
  contactId: string;
  value: number; // stored in USD base; converted at render time
  stage: Stage;
  closeDate: string; // yyyy-mm-dd
  owner: string;
  notes: string;
}

export interface Task {
  id: string;
  title: string;
  type: TaskType;
  contactId: string;
  dealId?: string;
  due: string; // yyyy-mm-dd
  priority: Priority;
  done: boolean;
}

export interface Activity {
  id: string;
  text: string;
  kind: ActivityKind;
  at: string; // ISO timestamp
  refId?: string;
}

export interface Settings {
  currency: CurrencyCode;
  userName: string;
  userRole: string;
  workspace: string;
}

export interface CrmData {
  contacts: Contact[];
  deals: Deal[];
  tasks: Task[];
  activity: Activity[];
  settings: Settings;
}
