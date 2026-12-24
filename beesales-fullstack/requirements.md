# BeeSales — Requirements

## Identity
- Product name: **BeeSales**. Emerald green + black + red identity (no purple, no amber). Dark mode by default with a working light mode.

## Accounts & security
- Real sign-in via **Manus OAuth** (Continue with Google / Microsoft / GitHub / Manus). No password is ever collected or stored by BeeSales.
- Sessions use the platform `webdev_app_session` cookie: HttpOnly, Secure, SameSite=None, server-validated JWT (HS256, project binding, expiry). Preview auto-login and the Bearer fallback are supported.
- Every workspace read/write is authenticated server-side and scoped to the signed-in user — one user's CRM data is never exposed to another.
- State-changing API calls are origin-checked; request bodies are size-capped; security headers (nosniff, referrer, permissions, COOP) are set on every response. No framing headers, so the embedded Preview loads.
- Signed-in users' CRM data persists in the managed database (`workspaces` table, one JSON dataset per user) and syncs automatically; `localStorage` remains an offline fallback. On first sign-in the workspace starts **clean and empty** (no sample data is imposed); existing browser-local records, when present, migrate up once instead of being discarded.
- Optional Supabase mirror: when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set (server-only), every save mirrors to `public.beesales_workspaces` in Supabase and a MySQL-missing workspace can be restored from there; if MySQL is unavailable (e.g. Vercel without `DATABASE_URL`) Supabase becomes the save target. RLS denies anon/authenticated access.

## Login-first gate & guest demo
- The app opens on a **sign-in gate**: no CRM data (demo, cached, or personal) is loaded into the UI before the user signs in or explicitly chooses the guest demo. State starts empty; account data is only read after an authenticated sign-in.
- **Guest demo for clients**: one tap opens the full CRM with sample data under an isolated browser key (`beesales-guest-demo-v1`). Guest edits stay in that browser only — they are **never** synced to any account or server workspace, and the UI says so honestly ("sample data, saved only in this browser").
- Returning from a provider sign-in lands with `?oauth_return=1`, which the gate consumes to enter account mode and then strips from the URL. A signed-out visitor is never auto-bounced into an OAuth redirect.

## Shell
- Fixed collapsible left sidebar (Dashboard, Pipeline, Contacts, Tasks, Settings) that works on mobile via an overlay toggle.
- Top header: global search with Cmd/Ctrl+K command palette, "+ Add" quick-action menu (Contact / Deal / Task), notifications bell with dropdown, profile menu (shows the signed-in account), theme toggle, sign out.
- Toast notification for every user action.
- Settings offers "Reset Demo Data" / "Load Sample Data".

## Dashboard
- KPI cards: Total Pipeline Value, Active Deals, Win Rate, Tasks Due Today — each with a trend badge **computed from the workspace itself** (no invented percentages, no fake "vs last month" claim).
- Revenue forecast chart (next 6 months from deal close dates; month labels include the year so cross-year buckets stay unambiguous; Won series in red, Pipeline in emerald) and Deals-by-Stage donut chart.
- Recent Activity feed that logs actions across the whole app (contacts, deals, tasks).

## Sales Pipeline
- Kanban columns: Lead, Contacted, Proposal, Negotiation, Closed Won.
- Drag-and-drop between columns plus a stage dropdown on each card.
- Live per-column deal count and value totals.
- Clicking a card opens a slide-over drawer to edit value, close date, owner, stage and notes (and delete).

## Contacts & Companies
- Searchable, filterable, sortable table: Name, Company, Email, Phone, Lead Status, Deal Value, Last Contacted.
- Filter pills: All, Hot Lead, Customer, Prospect, Churned.
- Full CRUD via modal; row click opens a Contact Profile drawer with linked deals, tasks, editable notes and an activity timeline.
- Export the filtered list to CSV (formula-injection-safe cell escaping; object URL revoked after a short delay so the download reliably starts).

## Tasks & Follow-ups
- Calls, emails and meetings linked to contacts (and optionally deals).
- Filters: All, Pending, Completed, Overdue. Priority badges: High, Medium, Low.
- Checkbox completion with strikethrough animation; KPI counters update instantly. Add/edit/delete tasks.

## Settings
- Profile (name, role) and workspace name — reflected in the header/profile menu.
- Theme toggle (dark/light) and currency selector ($, €, ₹) that reformats every monetary figure app-wide.

## Seed data & quality
- Sample data (10 contacts, 10 deals, 7 tasks) exists **only** for the guest demo and the explicit Settings → "Load Sample Data" action — never auto-seeded into a real account.
- No placeholder or "Coming Soon" controls — every button works. Fully responsive.
- Delivered for GitHub in two folders: `beesales-react-app` (standalone React, localStorage edition) and `beesales-fullstack` (React + Node/Express + database edition with Manus OAuth accounts). The managed Manus project in `/home/ubuntu/auracrm` is the full-stack edition, running live in Preview and publishable.
- VS Code support: `.vscode/launch.json`, `tasks.json`, `extensions.json` so the project runs beside the editor.
