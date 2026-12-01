-- ruby eats · database setup
-- Paste this whole file into Supabase → SQL Editor → New query, then click Run.
-- Safe to run more than once.

-- ── ideas: every food idea / recipe ─────────────────────────────────────────
create table if not exists public.ideas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  icon        text not null default 'onigiri',
  photo_path  text,
  status      text not null default 'try' check (status in ('made', 'try')),
  times_made  integer not null default 0 check (times_made >= 0),
  ingredients text array not null default '{}',
  note        text,
  recipe      text,
  source_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists ideas_user_id_idx on public.ideas (user_id);

-- ── pantry: one row per person, a list of what's in the kitchen ─────────────
create table if not exists public.pantry (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  items      text array not null default '{}',
  updated_at timestamptz not null default now()
);

-- ── row level security: you only ever see your own stuff ───────────────────
alter table public.ideas enable row level security;
alter table public.pantry enable row level security;

grant select, insert, update, delete on public.ideas to authenticated;
grant select, insert, update, delete on public.pantry to authenticated;

drop policy if exists "ideas: read own" on public.ideas;
create policy "ideas: read own" on public.ideas
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "ideas: add own" on public.ideas;
create policy "ideas: add own" on public.ideas
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "ideas: edit own" on public.ideas;
create policy "ideas: edit own" on public.ideas
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "ideas: delete own" on public.ideas;
create policy "ideas: delete own" on public.ideas
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "pantry: read own" on public.pantry;
create policy "pantry: read own" on public.pantry
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "pantry: add own" on public.pantry;
create policy "pantry: add own" on public.pantry
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "pantry: edit own" on public.pantry;
create policy "pantry: edit own" on public.pantry
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ── photos: private bucket, each person writes into their own folder ───────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, '{image/jpeg,image/png,image/webp}')
on conflict (id) do nothing;

drop policy if exists "photos: read own" on storage.objects;
create policy "photos: read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and split_part(name, '/', 1) = (select auth.uid())::text);

drop policy if exists "photos: add own" on storage.objects;
create policy "photos: add own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and split_part(name, '/', 1) = (select auth.uid())::text);

drop policy if exists "photos: delete own" on storage.objects;
create policy "photos: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and split_part(name, '/', 1) = (select auth.uid())::text);
