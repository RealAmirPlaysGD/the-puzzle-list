-- Puzzle Lab: display names, cosmetics and themes.
-- Paste this in the Supabase SQL editor and press Run.

-- 1. New profile fields.
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists frame_id text;
alter table public.profiles add column if not exists background_id text;
alter table public.profiles add column if not exists theme_id text;

-- 2. Cosmetics that a player bought with points.
create table if not exists public.cosmetic_purchases (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  cost integer not null check (cost >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.cosmetic_purchases enable row level security;

drop policy if exists "Players read their own cosmetics" on public.cosmetic_purchases;
create policy "Players read their own cosmetics"
on public.cosmetic_purchases
for select
using (user_id = auth.uid());

-- 3. Points left = earned points minus points spent in the shop.
create or replace function public.get_my_spent_points()
returns integer
language sql
security definer
set search_path = public
as $$
  select coalesce(sum(cost), 0)::integer
  from public.cosmetic_purchases
  where user_id = auth.uid();
$$;

create or replace function public.get_my_balance()
returns integer
language sql
security definer
set search_path = public
as $$
  select greatest(
    coalesce((select points from public.public_leaderboard where user_id = auth.uid()), 0)
      - coalesce((select sum(cost) from public.cosmetic_purchases where user_id = auth.uid()), 0),
    0
  )::integer;
$$;

-- 4. Buy a cosmetic.
create or replace function public.buy_cosmetic(p_item_id text, p_cost integer)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_balance integer;
begin
  if v_user is null then
    return 'not_signed_in';
  end if;

  if p_item_id is null or p_cost is null or p_cost < 0 then
    return 'bad_item';
  end if;

  if exists (
    select 1 from public.cosmetic_purchases
    where user_id = v_user and item_id = p_item_id
  ) then
    return 'owned';
  end if;

  select public.get_my_balance() into v_balance;

  if v_balance < p_cost then
    return 'not_enough_points';
  end if;

  insert into public.cosmetic_purchases (user_id, item_id, cost)
  values (v_user, p_item_id, p_cost);

  return 'ok';
end;
$$;

-- 5. Put a cosmetic on the profile. A null item removes it.
create or replace function public.equip_cosmetic(p_slot text, p_item_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    return 'not_signed_in';
  end if;

  if p_slot not in ('frame', 'background') then
    return 'bad_slot';
  end if;

  if p_item_id is not null and not exists (
    select 1 from public.cosmetic_purchases
    where user_id = v_user and item_id = p_item_id
  ) then
    return 'not_owned';
  end if;

  update public.profiles
  set
    frame_id = case when p_slot = 'frame' then p_item_id else frame_id end,
    background_id = case when p_slot = 'background' then p_item_id else background_id end
  where id = v_user;

  return 'ok';
end;
$$;

grant execute on function public.get_my_spent_points() to anon, authenticated;
grant execute on function public.get_my_balance() to anon, authenticated;
grant execute on function public.buy_cosmetic(text, integer) to authenticated;
grant execute on function public.equip_cosmetic(text, text) to authenticated;

-- 6. Check.
select column_name
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
  and column_name in ('display_name', 'frame_id', 'background_id', 'theme_id');
