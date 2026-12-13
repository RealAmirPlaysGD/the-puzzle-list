-- Puzzle Lab: extra badges.
-- Paste this in the Supabase SQL editor and press Run.

-- 1. Add the VIP badge to the badge list.
insert into public.badges (id, name, description)
values ('vip', 'VIP', 'Puzzle Lab VIP member')
on conflict (id) do nothing;

-- 2. Give VIP to the owner account (username amirvr).
insert into public.user_badges (user_id, badge_id)
select id, 'vip' from public.profiles where username = 'amirvr'
on conflict do nothing;

-- 3. Let every visitor read saved badges, so the leaderboard can show them.
drop policy if exists "Saved badges are public" on public.user_badges;

create policy "Saved badges are public"
on public.user_badges
for select
using (true);

-- Optional: give a badge by hand, for example FORMER TOP 1.
-- insert into public.user_badges (user_id, badge_id)
-- select id, 'former_top_1' from public.profiles where username = 'amirvr';
