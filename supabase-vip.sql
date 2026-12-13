-- Puzzle Lab: real VIP from Stripe payments.
-- Paste this in the Supabase SQL editor and press Run.

-- 1. A table that records each paid VIP plan.
create table if not exists public.vip_members (
  user_id uuid primary key,
  plan text,
  price text,
  stripe_session_id text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.vip_members enable row level security;

-- 2. A member can read their own VIP row.
drop policy if exists "Read my VIP row" on public.vip_members;

create policy "Read my VIP row"
on public.vip_members
for select
to authenticated
using (auth.uid() = user_id);

-- 3. Make sure the VIP badge is in the badge list.
insert into public.badges (id, name, description)
values ('vip', 'VIP', 'Puzzle Lab VIP member')
on conflict (id) do nothing;

-- 4. Give VIP to the owner account now.
insert into public.user_badges (user_id, badge_id)
select id, 'vip' from public.profiles where username = 'amirvr'
on conflict do nothing;

-- 5. Show the buyer who is VIP. The table is written by the webhook only.
--    Nobody can write it from the browser.
