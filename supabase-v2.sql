-- Run once in the Supabase SQL editor of the intended Sowers project.
-- Create the two invited users in Authentication first, then add their UUIDs
-- to sowers_members using the SQL editor (never from the browser).
create table if not exists public.sowers_members (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.sowers_members enable row level security;
revoke all on public.sowers_members from anon, authenticated;
grant select on public.sowers_members to authenticated;
create policy "Members see own membership" on public.sowers_members
 for select to authenticated using (user_id = auth.uid());

create table if not exists public.sowers_workspace (
 id text primary key check (id = 'sowers'),
 version bigint not null default 1 check (version > 0),
 payload jsonb not null check (jsonb_typeof(payload) = 'object'),
 updated_at timestamptz not null default now()
);
alter table public.sowers_workspace enable row level security;
revoke all on public.sowers_workspace from anon, authenticated;
grant select, insert, update on public.sowers_workspace to authenticated;
create policy "Members read workspace" on public.sowers_workspace
 for select to authenticated using (exists(select 1 from public.sowers_members where user_id=auth.uid()));
create policy "Members create workspace" on public.sowers_workspace
 for insert to authenticated with check (exists(select 1 from public.sowers_members where user_id=auth.uid()));
create policy "Members update workspace" on public.sowers_workspace
 for update to authenticated using (exists(select 1 from public.sowers_members where user_id=auth.uid()))
 with check (exists(select 1 from public.sowers_members where user_id=auth.uid()));

-- Example only; replace UUIDs with the real Authentication user IDs:
-- insert into public.sowers_members(user_id) values ('UUID-LINH'), ('UUID-VAN');
