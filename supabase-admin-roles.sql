-- Puzzle Lab: let signed-in players read their own role.
-- Paste this in the Supabase SQL editor and press Run.
-- It does not change any role rows. Owner and other roles stay as they are.

-- 1. Row Level Security must be on for public.user_roles.
alter table public.user_roles enable row level security;

-- 2. A signed-in player can read only their own role row.
drop policy if exists "Players read their own role" on public.user_roles;
create policy "Players read their own role"
on public.user_roles
for select
to authenticated
using (user_id = auth.uid());

-- 3. Let signed-in players read the table. RLS limits rows to their own row.
grant select on public.user_roles to authenticated;

-- Check: while signed in, this must show the user's own role.
select role from public.user_roles where user_id = auth.uid();
