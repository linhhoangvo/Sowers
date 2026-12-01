begin;

create table if not exists public.sowers_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.sowers_workspace (
  id text primary key check (id = 'sowers'),
  version bigint not null check (version > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.sowers_members enable row level security;
alter table public.sowers_workspace enable row level security;

revoke all on public.sowers_members, public.sowers_workspace from public, anon, authenticated;
grant select on public.sowers_members to authenticated;
grant select, insert, update on public.sowers_workspace to authenticated;

drop policy if exists sowers_read_own_membership on public.sowers_members;
create policy sowers_read_own_membership on public.sowers_members
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists sowers_members_only on public.sowers_workspace;
create policy sowers_members_only on public.sowers_workspace
  for all to authenticated
  using (exists (select 1 from public.sowers_members where user_id = (select auth.uid())))
  with check (exists (select 1 from public.sowers_members where user_id = (select auth.uid())));

commit;

-- Sau khi tạo hai tài khoản trong Authentication → Users, chạy riêng câu lệnh sau.
-- Thay hai UUID mẫu bằng User UID của Linh và Vân.
-- insert into public.sowers_members (user_id) values
--   ('00000000-0000-0000-0000-000000000001'),
--   ('00000000-0000-0000-0000-000000000002')
-- on conflict (user_id) do nothing;
