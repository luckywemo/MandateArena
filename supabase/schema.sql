-- Mandate Arena schema. Run this once in Supabase SQL Editor.
-- Server access only: the Next.js API routes use the service role key.
-- Row Level Security is enabled with no public policies, so browser clients
-- cannot read or write these tables directly. Never expose the service
-- role key in client code or in GitHub.

create table if not exists public.verifications (
  x_handle text primary key,
  code text,
  verified boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.scores (
  id bigint generated always as identity primary key,
  x_handle text not null,
  candidate text not null,
  mode text not null default 'season',
  vote_share numeric not null,
  finish_position int not null,
  trust int not null,
  zones_won int not null default 0,
  game_points int not null,
  is_holder boolean not null default false,
  week_key text not null,
  day_key text not null,
  seed text,
  streak int not null default 0,
  streak_bonus int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists scores_week_idx on public.scores(week_key, game_points desc);
create index if not exists scores_day_idx on public.scores(day_key, mode, game_points desc);
create index if not exists scores_handle_idx on public.scores(x_handle);

create table if not exists public.challenges (
  code text primary key,
  challenger text not null,
  opponent text,
  seed text not null,
  challenger_points int,
  opponent_points int,
  created_at timestamptz not null default now()
);

create table if not exists public.x_campaigns (
  x_handle text primary key,
  code text not null unique,
  candidate text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.x_posts (
  id bigint generated always as identity primary key,
  x_handle text not null,
  post_id text not null unique,
  post_url text not null,
  likes int not null default 0,
  replies int not null default 0,
  reposts int not null default 0,
  quotes int not null default 0,
  engagements int not null default 0,
  week_key text not null,
  day_key text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists x_posts_handle_idx on public.x_posts(x_handle);
create index if not exists x_posts_week_idx on public.x_posts(week_key, engagements desc);

alter table public.verifications enable row level security;
alter table public.scores enable row level security;
alter table public.challenges enable row level security;
alter table public.x_campaigns enable row level security;
alter table public.x_posts enable row level security;
-- No public policies on purpose. Only the server service role can access.

-- Daily campaign additions for existing projects:
alter table public.scores add column if not exists streak int not null default 0;
alter table public.scores add column if not exists streak_bonus int not null default 0;
alter table public.x_posts add column if not exists day_key text not null default '';
create index if not exists x_posts_day_idx on public.x_posts(day_key, engagements desc);

-- Referrals: one referrer per referee, attributed at X handle verification.
create table if not exists public.referrals (
  id bigint generated always as identity primary key,
  referrer text not null,
  referee text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists referrals_referrer_idx on public.referrals(referrer);
alter table public.referrals enable row level security;

-- Server-stamped move log. One row per played day per campaign; the server
-- uses it to enforce one move per calendar day and to replay the campaign
-- deterministically when a score is submitted.
create table if not exists public.moves (
  id bigint generated always as identity primary key,
  x_handle text not null,
  seed text not null,
  day int not null,
  move_date text not null,
  move_id text not null,
  travel_zone text not null,
  debate_pick int,
  promise_id text,
  attack_id text,
  candidate_id text not null,
  mode text not null default 'season',
  is_holder boolean not null default false,
  challenge_code text not null default '',
  move_secret text not null default '',
  created_at timestamptz not null default now(),
  unique(x_handle, seed, day)
);
create index if not exists moves_handle_seed_idx on public.moves(x_handle, seed, day);
alter table public.moves enable row level security;

-- Session tokens bind verified handles to a device. Issued at confirm time;
-- write routes require it so a verified handle cannot be claimed by strangers.
alter table public.verifications add column if not exists session_token text;

-- Funnel analytics: lightweight event log for conversion tracking.
create table if not exists public.events (
  id bigint generated always as identity primary key,
  event text not null,
  x_handle text not null default '',
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists events_event_idx on public.events(event, created_at);
alter table public.events enable row level security;

-- Meta badges on finished runs (President-elect, Zone sweep, ...). Computed
-- server-side at score time; display-only, never trusted from the client.
alter table public.scores add column if not exists badges jsonb not null default '[]';

-- Dilemma ("headquarters briefing") choice bundled with each day's move;
-- replayed deterministically alongside move_id/debate_pick.
alter table public.moves add column if not exists dilemma_pick int;
