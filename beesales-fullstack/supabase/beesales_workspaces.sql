-- BeeSales workspace mirror in Supabase.
-- Run once in the Supabase SQL editor (project: multi-agent-crm) if you are
-- setting up a fresh project. The hosted Manus project already has this
-- table; this file is the reproducible source for other deployments.
--
-- Design: one row per BeeSales user (user_id = Manus OAuth user id).
-- RLS is enabled with a service_role-only policy, so the publishable/anon
-- key can never read or write CRM data from the browser. The server uses
-- SUPABASE_SERVICE_ROLE_KEY (server-only secret) for REST mirror/restore.

create table if not exists public.beesales_workspaces (
  user_id bigint primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.beesales_workspaces enable row level security;

drop policy if exists "service_role only" on public.beesales_workspaces;
create policy "service_role only"
  on public.beesales_workspaces
  for all
  to service_role
  using (true)
  with check (true);
