-- votes table: one row per choice, one-vote-per-device enforced by unique(voter_id)
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  voter_id text not null,
  choice_id text not null,
  created_at timestamptz not null default now(),
  constraint votes_voter_id_unique unique (voter_id),
  constraint votes_choice_id_check check (
    choice_id in ('r1', 'r2', 'r3', 'r4', 'r5')
  )
);

create index if not exists votes_choice_id_idx on public.votes (choice_id);

alter table public.votes enable row level security;

-- No direct table access from clients; all access goes through the
-- security-definer functions below.

-- vote_counts: read-only aggregate view
create or replace view public.vote_counts as
select choice_id, count(*)::int as count
from public.votes
group by choice_id;

grant select on public.vote_counts to anon, authenticated;

-- cast_vote(voter_id, choice_id): inserts a vote, enforcing one vote per device.
-- Returns true if the vote was newly recorded, false if this voter already voted.
create or replace function public.cast_vote(p_voter_id text, p_choice_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count int;
begin
  if p_choice_id not in ('r1', 'r2', 'r3', 'r4', 'r5') then
    raise exception 'invalid choice_id: %', p_choice_id;
  end if;

  insert into public.votes (voter_id, choice_id)
  values (p_voter_id, p_choice_id)
  on conflict (voter_id) do nothing;

  get diagnostics inserted_count = row_count;
  return inserted_count > 0;
end;
$$;

grant execute on function public.cast_vote(text, text) to anon, authenticated;

-- my_vote(voter_id): read-only lookup of this voter's existing choice, if any.
create or replace function public.my_vote(p_voter_id text)
returns table (choice_id text)
language sql
security definer
set search_path = public
stable
as $$
  select v.choice_id from public.votes v where v.voter_id = p_voter_id;
$$;

grant execute on function public.my_vote(text) to anon, authenticated;
