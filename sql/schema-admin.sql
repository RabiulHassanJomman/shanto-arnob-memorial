-- ===========================================================================
--  Eternal Bond — admin, moderation & editable content
-- ===========================================================================
--  Run this AFTER schema.sql, once, in the Supabase SQL Editor.
--  Idempotent: safe to re-run. It will not un-approve anything.
--
--  Adds:
--    1. memories.status      — pending / approved / rejected moderation state
--    2. public.admins        — allowlist of who may moderate
--    3. public.is_admin()    — helper used by every write policy
--    4. site_profiles        — the two tribute cards, editable from /admin
--    5. site_settings        — page title and subtitle, editable from /admin
--    6. Rewritten policies   — public may submit but never publish
-- ===========================================================================


-- ---------------------------------------------------------------------------
-- 1. Moderation state on memories
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'memories' and column_name = 'status'
  ) then
    alter table public.memories
      add column status text not null default 'pending'
        check (status in ('pending', 'approved', 'rejected'));

    -- Anything that existed before moderation was introduced is already trusted.
    update public.memories set status = 'approved';
  end if;
end $$;

alter table public.memories add column if not exists reviewed_at   timestamptz;
alter table public.memories add column if not exists review_note   text;

create index if not exists memories_status_idx
  on public.memories (status, created_at desc);

comment on column public.memories.status is
  'pending = awaiting review, approved = live on the site, rejected = hidden.';
comment on column public.memories.is_published is
  'Legacy from the pre-moderation schema. Visibility is now decided by status alone.';


-- ---------------------------------------------------------------------------
-- 2. Who is allowed to moderate
-- ---------------------------------------------------------------------------

create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- A signed-in user may look up their own row (and nobody else's) so the app can
-- tell whether to show the dashboard. No recursion: it never queries the table
-- through its own policy.
drop policy if exists "Users may read their own admin row" on public.admins;
create policy "Users may read their own admin row"
  on public.admins for select to authenticated
  using (user_id = auth.uid());

-- Deliberately no insert/update/delete policy. Admins are added by hand in the
-- SQL editor (see the bootstrap block at the bottom of this file), so a
-- compromised admin session cannot mint more admins.


-- ---------------------------------------------------------------------------
-- 3. The helper every write policy leans on
-- ---------------------------------------------------------------------------
-- SECURITY DEFINER so it reads public.admins without triggering that table's
-- own RLS — which would otherwise recurse infinitely.

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;


-- ---------------------------------------------------------------------------
-- 4. Editable site content
-- ---------------------------------------------------------------------------

create table if not exists public.site_profiles (
  id           text primary key,              -- stable slug, e.g. 'shanto'
  position     int  not null default 0,       -- 0 = left card, 1 = right card
  name         text not null,
  born         text,
  passed       text,
  quote        text,
  portrait_url text,
  hometown     text,
  passion      text,
  updated_at   timestamptz not null default now()
);

create table if not exists public.site_settings (
  id         int primary key default 1 check (id = 1),   -- single-row table
  site_name  text not null default 'Eternal Bond',
  title      text not null default 'In Loving Memory',
  subtitle   text,
  updated_at timestamptz not null default now()
);

alter table public.site_profiles enable row level security;
alter table public.site_settings enable row level security;


-- ---------------------------------------------------------------------------
-- 5. Policies
-- ---------------------------------------------------------------------------

-- ---- memories -------------------------------------------------------------

drop policy if exists "Published memories are readable by everyone" on public.memories;
drop policy if exists "Anyone may contribute a memory"              on public.memories;
drop policy if exists "Approved memories are readable by everyone"  on public.memories;
drop policy if exists "Admins may read every memory"                on public.memories;
drop policy if exists "Anyone may submit a memory for review"       on public.memories;
drop policy if exists "Admins may add a memory directly"            on public.memories;
drop policy if exists "Admins may edit any memory"                  on public.memories;
drop policy if exists "Admins may delete any memory"                on public.memories;

-- Visitors see approved memories only.
create policy "Approved memories are readable by everyone"
  on public.memories for select to anon, authenticated
  using (status = 'approved');

-- Admins see everything, including the review queue.
create policy "Admins may read every memory"
  on public.memories for select to authenticated
  using (public.is_admin());

-- Visitors may submit, but only ever as 'pending'. The WITH CHECK is what stops
-- someone crafting a request that publishes itself straight to the site.
create policy "Anyone may submit a memory for review"
  on public.memories for insert to anon, authenticated
  with check (status = 'pending');

create policy "Admins may add a memory directly"
  on public.memories for insert to authenticated
  with check (public.is_admin());

create policy "Admins may edit any memory"
  on public.memories for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins may delete any memory"
  on public.memories for delete to authenticated
  using (public.is_admin());

-- ---- site content ---------------------------------------------------------

drop policy if exists "Site profiles are readable by everyone" on public.site_profiles;
drop policy if exists "Admins may write site profiles"         on public.site_profiles;

create policy "Site profiles are readable by everyone"
  on public.site_profiles for select to anon, authenticated using (true);

create policy "Admins may write site profiles"
  on public.site_profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Site settings are readable by everyone" on public.site_settings;
drop policy if exists "Admins may write site settings"         on public.site_settings;

create policy "Site settings are readable by everyone"
  on public.site_settings for select to anon, authenticated using (true);

create policy "Admins may write site settings"
  on public.site_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---- storage --------------------------------------------------------------

drop policy if exists "Admins may delete memorial media" on storage.objects;
create policy "Admins may delete memorial media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'memorial-media' and public.is_admin());


-- ===========================================================================
--  BOOTSTRAP — run this part after creating your admin user
-- ===========================================================================
--  1. Authentication -> Users -> Add user -> Create new user.
--     Give it your email and a strong password, and tick
--     "Auto Confirm User" so no confirmation email is needed.
--
--  2. Put your email in the line below, uncomment it, and run it:
--
-- insert into public.admins (user_id, email)
-- select id, email from auth.users where email = 'you@example.com'
-- on conflict (user_id) do nothing;
--
--  3. Confirm it worked — this must return one row:
--
-- select a.email, a.created_at from public.admins a;
--
--  While you are in the dashboard: Authentication -> Sign In / Providers ->
--  turn OFF "Allow new users to sign up". Nobody should be able to self-register
--  on a memorial site. The allowlist above means a stray signup still could not
--  moderate anything, but closing the door is better than trusting the lock.
-- ===========================================================================
