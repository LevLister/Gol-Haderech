-- גול הדרך – Supabase schema (applied to project "Lev's Project" as migrations goal_haderech_init + trips_params)
-- Users: auth.users (email + password) + public.profiles (created by trigger on sign-up).
-- Usage data: searches (every route request). Product data: trips + itinerary_blocks. Reference: teams, fixtures.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, email text, favorite_team text,
  marketing_consent boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.teams (
  id text primary key, name_en text not null, name_he text not null, league text not null, country text not null,
  city text not null, stadium text not null, lat double precision not null, lng double precision not null,
  tier smallint not null default 2, europe text
);
create table public.fixtures (
  id text primary key, competition text not null, home_team text not null, away_team text not null,
  match_date date not null, kickoff_local text, stage text,
  date_status text check (date_status in ('final','provisional','tbd')), source text,
  updated_at timestamptz not null default now()
);
create index fixtures_date_idx on public.fixtures (match_date);
create table public.searches (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  destination text not null, dest_country text, start_date date not null, end_date date not null,
  transport_mode text check (transport_mode in ('public','car')), competitions text[] default '{}', favorite_teams text[] default '{}',
  max_travel_hours numeric, allow_transfers boolean, candidates_count int, best_plan_matches int, best_plan_budget_eur numeric,
  params jsonb, created_at timestamptz not null default now()
);
create index searches_user_idx on public.searches (user_id);
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text, destination text not null, start_date date not null, end_date date not null,
  transport_mode text not null check (transport_mode in ('public','car')), favorite_teams text[] default '{}', competitions text[] default '{}',
  max_travel_hours numeric, plan_profile text, matches_count int, est_budget_eur numeric, params jsonb,
  created_at timestamptz not null default now()
);
create index trips_user_idx on public.trips (user_id);
create table public.itinerary_blocks (
  id bigint generated always as identity primary key,
  trip_id uuid not null references public.trips(id) on delete cascade,
  seq int not null, day date not null,
  block_type text not null check (block_type in ('arrive','leg','match','night','depart')),
  title text, fixture_ref text, kickoff_local text,
  date_status text check (date_status in ('final','provisional','tbd')),
  travel_mode text, travel_hours numeric, cost_eur numeric, details jsonb
);
create index blocks_trip_idx on public.itinerary_blocks (trip_id);

alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.fixtures enable row level security;
alter table public.searches enable row level security;
alter table public.trips enable row level security;
alter table public.itinerary_blocks enable row level security;

create policy "own profile read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "public read teams" on public.teams for select to anon, authenticated using (true);
create policy "public read fixtures" on public.fixtures for select to anon, authenticated using (true);
create policy "own searches insert" on public.searches for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own searches read" on public.searches for select to authenticated using ((select auth.uid()) = user_id);
create policy "own trips" on public.trips for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own blocks" on public.itinerary_blocks for all to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())));

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email, favorite_team, marketing_consent)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.email, new.raw_user_meta_data ->> 'favorite_team',
          coalesce((new.raw_user_meta_data ->> 'marketing_consent')::boolean, false));
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ============================================================
-- Analytics views (migration analytics_views)
-- Live summaries over the tables above: they include all past data and update by themselves.
-- security_invoker keeps RLS in force; API roles have no access, only the project owner
-- (Table Editor / SQL Editor) sees them.
-- ============================================================
create view public.stats_overview with (security_invoker = true) as
select
  (select count(*) from public.profiles)                                         as registered_users,
  (select count(*) from public.searches)                                         as total_searches,
  (select count(distinct user_id) from public.searches)                          as users_who_searched,
  (select count(*) from public.trips)                                            as saved_trips,
  round(100.0 * (select count(*) from public.trips) / nullif((select count(*) from public.searches), 0), 1) as save_rate_pct,
  (select round(avg(best_plan_matches), 1) from public.searches where best_plan_matches > 0) as avg_matches_per_route,
  (select round(avg(best_plan_budget_eur)) from public.searches where best_plan_budget_eur > 0) as avg_budget_eur,
  (select round(avg(end_date - start_date + 1), 1) from public.searches)       as avg_trip_days,
  (select round(avg(start_date - created_at::date), 0) from public.searches)    as avg_days_planned_ahead,
  round(100.0 * (select count(*) from public.searches where best_plan_matches = 0) / nullif((select count(*) from public.searches), 0), 1) as no_route_pct;

create view public.stats_top_destinations with (security_invoker = true) as
select initcap(destination) as destination, dest_country as country,
       count(*) as searches, count(distinct user_id) as users,
       round(avg(best_plan_matches), 1) as avg_matches_found,
       round(avg(end_date - start_date + 1), 1) as avg_trip_days,
       max(created_at) as last_search
from public.searches group by 1, 2 order by searches desc;

create view public.stats_popular_teams with (security_invoker = true) as
select t.name_he as team, t.name_en, t.league, count(*) as times_chosen, count(distinct s.user_id) as users
from public.searches s
cross join lateral unnest(s.favorite_teams) as fav(team_id)
join public.teams t on t.id = fav.team_id
group by 1, 2, 3 order by times_chosen desc;

create view public.stats_favorite_clubs with (security_invoker = true) as
select t.name_he as team, t.name_en, t.league, count(*) as fans
from public.profiles p join public.teams t on t.id = p.favorite_team
group by 1, 2, 3 order by fans desc;

create view public.stats_competitions with (security_invoker = true) as
select comp as competition, count(*) as searches_including,
       round(100.0 * count(*) / nullif((select count(*) from public.searches), 0), 1) as pct_of_searches
from public.searches s cross join lateral unnest(s.competitions) as c(comp)
group by 1 order by 2 desc;

create view public.stats_transport with (security_invoker = true) as
select case transport_mode when 'public' then 'תחבורה ציבורית' when 'car' then 'רכב שכור' else transport_mode end as transport,
       count(*) as searches,
       round(100.0 * count(*) / nullif((select count(*) from public.searches), 0), 1) as pct,
       round(avg(best_plan_matches), 1) as avg_matches_found,
       round(avg(best_plan_budget_eur)) as avg_budget_eur,
       round(avg(max_travel_hours), 1) as avg_max_travel_hours
from public.searches group by transport_mode order by searches desc;

create view public.stats_travel_months with (security_invoker = true) as
select to_char(date_trunc('month', start_date), 'YYYY-MM') as travel_month,
       count(*) as searches, count(distinct user_id) as users
from public.searches group by 1 order by 1;

create view public.stats_daily_activity with (security_invoker = true) as
with days as (
  select created_at::date as day from public.profiles
  union select created_at::date from public.searches
  union select created_at::date from public.trips
)
select d.day,
       (select count(*) from public.profiles p where p.created_at::date = d.day) as new_users,
       (select count(*) from public.searches s where s.created_at::date = d.day) as searches,
       (select count(*) from public.trips t where t.created_at::date = d.day)    as trips_saved
from days d order by d.day desc;

revoke all on public.stats_overview, public.stats_top_destinations, public.stats_popular_teams,
  public.stats_favorite_clubs, public.stats_competitions, public.stats_transport,
  public.stats_travel_months, public.stats_daily_activity from anon, authenticated;
