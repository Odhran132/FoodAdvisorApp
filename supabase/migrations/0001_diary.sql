create extension if not exists pgcrypto;

create table diary_entries (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  barcode text,
  product_name text not null,
  brand text,
  calories numeric,
  protein numeric,
  carbs numeric,
  fat numeric,
  serving_grams numeric not null default 100,
  meal_type text not null default 'snack' check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index diary_entries_device_id_logged_at_idx on diary_entries (device_id, logged_at);

create table daily_goals (
  device_id text primary key,
  calorie_goal numeric not null default 2000,
  protein_goal numeric,
  carbs_goal numeric,
  fat_goal numeric,
  updated_at timestamptz not null default now()
);

alter table diary_entries enable row level security;
alter table daily_goals enable row level security;

-- Interim Phase-3 policy: the app scopes rows to a device_id it generates
-- itself, but nothing here cryptographically ties the anon key to that
-- device_id (RLS can't verify a client-supplied value without real auth).
-- Anyone holding the anon key and a guessed device_id could read/write that
-- device's rows. This is acceptable for the current development phase and
-- must be replaced with auth.uid()-scoped policies once Supabase Auth
-- lands in Phase 4.
create policy "device can manage its own diary entries" on diary_entries
  for all using (true) with check (true);

create policy "device can manage its own goals" on daily_goals
  for all using (true) with check (true);
