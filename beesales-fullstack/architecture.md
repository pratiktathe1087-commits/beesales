# BeeSales — Architecture & Design

## Product summary

BeeSales is a modern, fully functional CRM. The managed project is a full-stack app: React + TypeScript frontend, Node.js/Express backend, and a managed MySQL-compatible database. Sign-in uses Manus OAuth (Google / Microsoft / GitHub / Manus) — BeeSales never handles passwords. Each signed-in user's contacts, deals, tasks, activity and settings persist server-side in a per-user `workspaces` row and sync automatically, with `localStorage` as an offline fallback. When `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are configured, saves also mirror to Supabase (`public.beesales_workspaces`, RLS service-role-only) and can restore a workspace MySQL no longer has. The same CRM UI also ships as a standalone React folder for GitHub (localStorage edition, no backend).

## Design

- **Design Movement:** Linear / Attio-inspired SaaS precision with a hive identity — "hive precision".
- **Core Principles:** Calm density (lots of signal, no noise); every number is live and clickable; actions give instant feedback (toasts + activity feed); keyboard-first power features (Cmd+K).
- **Color Philosophy:** Deep black-green ink (`#07130E`) as the canvas in dark mode so emerald `#10B981` glows like a hive cell lit from within; red `#DC2626` is reserved for urgency (overdue tasks, alerts, destructive actions); light mode is a clean paper slate with the same emerald/black/red roles. No purple, no amber anywhere.
- **Layout Paradigm:** Fixed collapsible left sidebar + sticky top bar; content views swap in place; detail views are slide-over drawers, never page jumps.
- **Signature Elements:** Emerald hexagon bee mark with a bold "B"; emerald glow on the active nav; stage-colored pipeline columns; red alert accents only where action is needed.
- **Interaction Philosophy:** Direct manipulation — drag deals between stages, tick tasks with a strikethrough sweep, switch currency and watch every figure reformat instantly.
- **Animation:** 180–240ms ease-out transitions on drawers, modals, hovers and the task strikethrough; charts animate on mount.
- **Typography System:** Inter (UI) with tabular numerals for money/metrics; tight tracking on headings.
- **Brand Essence:** "The CRM that hums." Busy teams who want pipeline clarity without enterprise bloat. Adjectives: sharp, precise, swift.
- **Brand Voice:** "Your pipeline, in full flight." / "Move a deal. We'll log the hum." Short, confident, friendly.
- **Wordmark & Logo:** Emerald hexagon with a bold "B" cut — the hive cell.
- **Signature Brand Color:** Hive Emerald `#10B981`.

## Stack

- Frontend: React 19 + TypeScript + Vite, Tailwind CSS v4, lucide-react icons, Recharts charts, Sonner toasts, tRPC client for `auth.me` / logout.
- Backend: Node.js + Express + TypeScript (`server/_core/`), Drizzle ORM over a managed MySQL-compatible database.
- Auth: Manus OAuth via the starter SDK (`server/_core/sdk.ts`, `oauth.ts`): authorization-code flow with a `__Host-` state nonce cookie (CSRF protection), HS256 session JWT in the `webdev_app_session` cookie (HttpOnly, Secure, SameSite=None), first-time user sync via `GetUserInfoWithJwt`, team-role handling per platform contract. Preview auto-login works through the same cookie plus a Bearer-token fallback mirrored in sessionStorage.
- Theme (dark/light) via class-based dark mode, persisted separately.

## Backend API (BeeSales-owned routes, `server/_core/beesales-auth.ts`)

- `GET /api/health` — unauthenticated readiness probe.
- `GET /api/auth/me` — current Manus OAuth user (401 when signed out).
- `POST /api/auth/signout` — clears the platform session cookie (origin-checked).
- `GET /api/workspace` — the signed-in user's CRM dataset, or `null` on first sign-in.
- `PUT /api/workspace` — save the dataset: origin-checked, per-user rate-limited (120/min), 64 KB payload cap, shape-validated, always scoped by the authenticated user id.
- `GET /api/oauth/start?provider=google|microsoft|github` and `GET /api/oauth/callback` — platform provider flow (starter).
- `POST /api/trpc/*` — starter tRPC API (`auth.me`, `auth.logout`, system router).

Security headers on every response: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/microphone/geolocation off), `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `x-powered-by` disabled, 256 KB global JSON body cap. Deliberately no `X-Frame-Options` / `frame-ancestors`: the Manus Preview embeds the app cross-site and framing headers would blank it.

## Structure

- `client/src/crm/` — the CRM: `Shell.tsx` (login-first gate via `useAuth`: empty initial state, account hydration only in account mode, isolated guest demo under `beesales-guest-demo-v1`, workspace sync, navigation, command palette), `AuthScreen.tsx` (provider sign-in buttons via `startLogin()` + guest-demo entry), `Dashboard.tsx`, `Pipeline.tsx`, `Contacts.tsx`, `Tasks.tsx`, `Settings.tsx`, `forms.tsx`, `taskform.tsx`, `ui.tsx`, `constants.ts`, `seed.ts`, `types.ts`.
- `api/index.ts` + `vercel.json` — Vercel serverless deployment: `/api/*` rewrites to one function reusing `createApp()`; static client from `dist/public`. Requires `DATABASE_URL` and/or Supabase env (see `.env.example`).
- `client/src/_core/hooks/useAuth.ts` — starter hook over `trpc.auth.me` + logout.
- `server/_core/index.ts` — `createApp()` builds the Express app (security middleware, route wiring, Vite dev / static prod / API-only Vercel mode); auto-starts only when run directly.
- `server/_core/beesales-auth.ts` — BeeSales session/workspace routes.
- `server/db.ts` — connection pool (idle-timeout safe, read-retry on connection loss) + user/workspace queries.
- `drizzle/schema.ts` — `users` (platform OAuth identity), `workspaces` (per-user JSON CRM data). Earlier custom-auth tables/columns were removed; see `drizzle/0002_*.sql`.
- `.vscode/` — launch configs, tasks and extension recommendations for running BeeSales beside VS Code.

## Data model

- `Contact { id, name, company, email, phone, status, lastContacted, notes, owner }`
- `Deal { id, title, contactId, value (USD base), stage, closeDate, owner, notes }`
- `Task { id, title, type (Call|Email|Meeting), contactId, due, priority, done }`
- `Activity { id, text, kind, at, refId? }` — append-only feed, newest first.
- `Settings { currency (USD|EUR|INR), userName, userRole, workspace }` — money values are stored in USD and converted at render time with fixed rates, so switching currency reformats the whole app instantly.
- Server: one `workspaces.data` JSON blob per user id; first sign-in starts a clean empty workspace (migrating existing browser-local records up once when present). Optional Supabase mirror row per user in `public.beesales_workspaces` (see `supabase/beesales_workspaces.sql`).

## Key interactions

- Kanban: HTML5 drag-and-drop plus an in-card stage dropdown fallback; column totals recompute live.
- Global search: Cmd/Ctrl+K command palette across contacts, deals and tasks.
- CSV export of the currently filtered contact list.
- Every mutation logs an activity entry, fires a toast, persists locally and syncs to the user's server workspace (debounced).
