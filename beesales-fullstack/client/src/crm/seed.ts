import { addDaysISO, todayISO } from "./constants";
import type { CrmData } from "./types";

export function seedData(): CrmData {
  const t = todayISO();
  const ago = (n: number) => addDaysISO(t, -n);
  const ahead = (n: number) => addDaysISO(t, n);
  const now = Date.now();
  const act = (id: string, text: string, kind: "contact" | "deal" | "task" | "system", minsAgo: number, refId?: string) => ({
    id,
    text,
    kind,
    at: new Date(now - minsAgo * 60000).toISOString(),
    refId,
  });

  return {
    contacts: [
      { id: "c1", name: "Sarah Mitchell", company: "Northwind Traders", email: "sarah@northwind.io", phone: "+1 (415) 555-0132", status: "Hot Lead", lastContacted: ago(1), notes: "Requested a demo for the sales team. Price-sensitive but very engaged — decision maker is the VP of Sales.", owner: "Ava Chen" },
      { id: "c2", name: "David Okafor", company: "Helios Energy", email: "david@heliosenergy.com", phone: "+1 (646) 555-0177", status: "Customer", lastContacted: ago(2), notes: "Renewed annually since 2022. Expanding to the EU region this quarter — upsell opportunity.", owner: "Marcus Webb" },
      { id: "c3", name: "Emily Zhang", company: "PixelPerfect Studio", email: "emily@pixelperfect.co", phone: "+1 (206) 555-0119", status: "Prospect", lastContacted: ago(5), notes: "Found us via the pricing page. Small studio, needs light-weight CRM for client follow-ups.", owner: "Priya Nair" },
      { id: "c4", name: "James Carter", company: "Summit Logistics", email: "j.carter@summitlog.com", phone: "+1 (312) 555-0148", status: "Customer", lastContacted: ago(0), notes: "Just signed the enterprise add-on. Onboarding call scheduled with their ops team.", owner: "Ava Chen" },
      { id: "c5", name: "Maria Gonzalez", company: "Bloom & Co Retail", email: "maria@bloomandco.shop", phone: "+1 (786) 555-0161", status: "Prospect", lastContacted: ago(8), notes: "Interested in inventory-linked CRM. Asked for a quote covering 14 stores.", owner: "Leo Fischer" },
      { id: "c6", name: "Tom Becker", company: "Atlas Fitness", email: "tom@atlasfitness.fit", phone: "+1 (512) 555-0123", status: "Hot Lead", lastContacted: ago(3), notes: "Churn risk at their current tool. Wants migration help and a 3-month pilot.", owner: "Marcus Webb" },
      { id: "c7", name: "Ananya Rao", company: "CloudKite Labs", email: "ananya@cloudkite.dev", phone: "+91 98200 44117", status: "Customer", lastContacted: ago(4), notes: "Product-led team. Renewal coming up — usage is up 40% quarter over quarter.", owner: "Priya Nair" },
      { id: "c8", name: "Robert Hayes", company: "Hayes & Partners Law", email: "rhayes@hayespartners.com", phone: "+1 (212) 555-0190", status: "Churned", lastContacted: ago(45), notes: "Churned after a pricing dispute. Left the door open — check back in Q3 with the new tier.", owner: "Leo Fischer" },
      { id: "c9", name: "Lisa Park", company: "HarborView Hotels", email: "lpark@harborview.com", phone: "+1 (619) 555-0154", status: "Prospect", lastContacted: ago(6), notes: "Managing 3 properties. Needs group-wide pipeline visibility for corporate bookings.", owner: "Ava Chen" },
      { id: "c10", name: "Omar Haddad", company: "MedSupply Direct", email: "omar@medsupplydirect.com", phone: "+1 (773) 555-0188", status: "Hot Lead", lastContacted: ago(1), notes: "Compliance-heavy buyer. Security review packet sent — awaiting legal sign-off.", owner: "Marcus Webb" },
    ],
    deals: [
      { id: "d1", title: "Northwind — Sales Cloud Rollout", contactId: "c1", value: 48000, stage: "Lead", closeDate: ahead(38), owner: "Ava Chen", notes: "Inbound demo request from the website. Qualify budget and team size on the first call." },
      { id: "d2", title: "Helios — EU Expansion Licence", contactId: "c2", value: 92500, stage: "Negotiation", closeDate: ahead(9), owner: "Marcus Webb", notes: "Legal is reviewing the DPA. Procurement asked for a 3-year term discount — prepare options." },
      { id: "d3", title: "PixelPerfect — Starter Plan", contactId: "c3", value: 7200, stage: "Lead", closeDate: ahead(21), owner: "Priya Nair", notes: "Self-serve trial running. Nudge with the onboarding checklist email." },
      { id: "d4", title: "Summit — Enterprise Add-on", contactId: "c4", value: 120000, stage: "Closed Won", closeDate: ago(6), owner: "Ava Chen", notes: "Signed! Kickoff with ops team scheduled. Expansion seats likely in Q2." },
      { id: "d5", title: "Bloom & Co — Retail Suite Quote", contactId: "c5", value: 36500, stage: "Proposal", closeDate: ahead(14), owner: "Leo Fischer", notes: "Quote sent for 14 stores. Maria is comparing against a legacy spreadsheet workflow." },
      { id: "d6", title: "Atlas Fitness — Migration Pilot", contactId: "c6", value: 28900, stage: "Contacted", closeDate: ahead(26), owner: "Marcus Webb", notes: "Pilot scope agreed in principle. Needs data-migration plan from support." },
      { id: "d7", title: "CloudKite — Renewal + Seats", contactId: "c7", value: 64750, stage: "Proposal", closeDate: ahead(17), owner: "Priya Nair", notes: "Renewal at 40 seats, up from 28. CFO approval expected this week." },
      { id: "d8", title: "HarborView — Group Rollout", contactId: "c9", value: 58300, stage: "Contacted", closeDate: ahead(31), owner: "Ava Chen", notes: "Intro call done. Next: stakeholder workshop with the three property GMs." },
      { id: "d9", title: "MedSupply — Compliance Package", contactId: "c10", value: 78400, stage: "Negotiation", closeDate: ahead(12), owner: "Marcus Webb", notes: "Security packet delivered. Their legal team has questions on data residency — loop in support." },
      { id: "d10", title: "Helios — Support SLA Upgrade", contactId: "c2", value: 15600, stage: "Closed Won", closeDate: ago(19), owner: "Marcus Webb", notes: "Closed after the QBR. SLA upgrade live from this month." },
    ],
    tasks: [
      { id: "t1", title: "Call Sarah Mitchell about demo recap", type: "Call", contactId: "c1", dealId: "d1", due: t, priority: "High", done: false },
      { id: "t2", title: "Send Helios the 3-year term options", type: "Email", contactId: "c2", dealId: "d2", due: t, priority: "High", done: false },
      { id: "t3", title: "Onboarding kickoff with Summit ops team", type: "Meeting", contactId: "c4", dealId: "d4", due: ahead(1), priority: "Medium", done: false },
      { id: "t4", title: "Follow up on Bloom & Co quote", type: "Email", contactId: "c5", dealId: "d5", due: ago(2), priority: "Medium", done: false },
      { id: "t5", title: "Atlas Fitness migration scoping call", type: "Call", contactId: "c6", dealId: "d6", due: ahead(2), priority: "High", done: false },
      { id: "t6", title: "Prepare CloudKite renewal deck", type: "Email", contactId: "c7", dealId: "d7", due: ahead(3), priority: "Low", done: false },
      { id: "t7", title: "HarborView stakeholder workshop invite", type: "Meeting", contactId: "c9", dealId: "d8", due: ago(1), priority: "Medium", done: true },
      { id: "t8", title: "MedSupply legal Q&A follow-up", type: "Email", contactId: "c10", dealId: "d9", due: t, priority: "Medium", done: false },
    ],
    activity: [
      act("a1", "Deal moved to Negotiation: Helios — EU Expansion Licence", "deal", 35, "d2"),
      act("a2", "Task completed: HarborView stakeholder workshop invite", "task", 150, "t7"),
      act("a3", "Contact created: Omar Haddad (MedSupply Direct)", "contact", 320, "c10"),
      act("a4", "Deal won: Summit — Enterprise Add-on", "deal", 1440, "d4"),
      act("a5", "Task created: Call Sarah Mitchell about demo recap", "task", 2880, "t1"),
      act("a6", "Contact updated: Ananya Rao (CloudKite Labs)", "contact", 4320, "c7"),
    ],
    settings: { currency: "USD", userName: "Alex Morgan", userRole: "Sales Manager", workspace: "BeeSales HQ" },
  };
}
