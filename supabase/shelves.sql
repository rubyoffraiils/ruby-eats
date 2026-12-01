-- ruby eats · pantry shelves (produce, meat & fish, ...)
-- Paste into Supabase → SQL Editor (make sure the source dropdown says Primary Database), then Run.
-- Safe to run more than once.

-- where you put things yourself, when it isn't where the app would guess: { "kimchi": "produce" }
alter table public.pantry add column if not exists shelves jsonb not null default '{}';
