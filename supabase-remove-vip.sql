-- Puzzle Lab: remove the VIP system from the database.
-- Paste this in the Supabase SQL editor and press Run.
-- It removes VIP rows, the VIP function and the VIP table.
-- It does not touch accounts, points, profiles or puzzles.

-- 1. Remove the VIP daily bonus function, with every overload.
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as name
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'claim_vip_daily_bonus'
  loop
    execute 'drop function if exists ' || fn.name || ' cascade';
  end loop;
end
$$;

-- 2. Remove the VIP table and its policies.
drop table if exists public.vip_members cascade;

-- 3. Remove VIP badges from every account.
delete from public.user_badges where badge_id like 'vip%';

-- 4. Remove the VIP badge from the badge list.
delete from public.badges where id like 'vip%';

-- 5. Remove the old VIP daily bonus rows. Their 5 points go too.
delete from public.puzzle_completions where puzzle_id like 'vip_bonus_%';

-- 6. Remove a VIP account role, if one exists.
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'user_roles'
  ) then
    execute 'delete from public.user_roles where role like ''vip%''';
  end if;
end
$$;

-- Check: this must return no rows.
select 'user_badges' as place, badge_id as value
from public.user_badges where badge_id like 'vip%'
union all
select 'badges', id from public.badges where id like 'vip%';
