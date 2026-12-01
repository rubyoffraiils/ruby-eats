-- ruby eats · folders (breakfast, dessert, ...)
-- Paste into Supabase → SQL Editor (make sure the source dropdown says Primary Database), then Run.
-- Safe to run more than once.

create table if not exists public.folders (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

create unique index if not exists folders_user_name_idx on public.folders (user_id, lower(name));

-- a recipe can live in any number of folders
alter table public.ideas add column if not exists folder_ids uuid array not null default '{}';

alter table public.folders enable row level security;
grant select, insert, update, delete on public.folders to authenticated;

drop policy if exists "folders: read own" on public.folders;
create policy "folders: read own" on public.folders
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "folders: add own" on public.folders;
create policy "folders: add own" on public.folders
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "folders: edit own" on public.folders;
create policy "folders: edit own" on public.folders
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "folders: delete own" on public.folders;
create policy "folders: delete own" on public.folders
  for delete to authenticated using ((select auth.uid()) = user_id);
