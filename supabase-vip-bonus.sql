-- Puzzle Lab: 5 extra points each day for VIP members.
-- Paste this in the Supabase SQL editor and press Run.

-- The bonus is saved as a completion with an id like vip_bonus_2026-12-13.
-- That id is not a real puzzle, so the link to the puzzles table must go.
alter table public.puzzle_completions
  drop constraint if exists puzzle_completions_puzzle_id_fkey;

create or replace function public.claim_vip_daily_bonus()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_id text;
begin
  if v_user is null then
    raise exception 'Please sign in first.';
  end if;

  if not exists (
    select 1 from public.user_badges
    where user_id = v_user and badge_id = 'vip'
  ) then
    raise exception 'Only VIP members can collect this bonus.';
  end if;

  v_id := 'vip_bonus_' || to_char(now() at time zone 'utc', 'YYYY-MM-DD');

  if exists (
    select 1 from public.puzzle_completions
    where user_id = v_user and puzzle_id = v_id
  ) then
    raise exception 'You already collected today''s VIP bonus.';
  end if;

  insert into public.puzzle_completions (user_id, puzzle_id, points_awarded)
  values (v_user, v_id, 5);

  return 5;
end;
$$;

grant execute on function public.claim_vip_daily_bonus() to authenticated;
