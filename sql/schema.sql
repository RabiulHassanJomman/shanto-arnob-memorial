-- ===========================================================================
--  Eternal Bond — Supabase setup script
-- ===========================================================================
--  Run this once in the Supabase dashboard:  SQL Editor -> New query -> Run.
--  It is idempotent: re-running it will not destroy existing memories.
--
--  Creates:
--    1. public.memories        — metadata for every shared photo / video
--    2. storage bucket         — "memorial-media" (public read)
--    3. RLS + storage policies — anonymous visitors may read everything and
--                                contribute new memories, but may never edit
--                                or delete what someone else has left behind.
-- ===========================================================================


-- ---------------------------------------------------------------------------
-- 1. The memories table
-- ---------------------------------------------------------------------------

create table if not exists public.memories (
  id             uuid primary key default gen_random_uuid(),
  uploader_name  text        not null check (char_length(trim(uploader_name)) between 1 and 80),
  caption        text        not null check (char_length(trim(caption))       between 1 and 280),
  category       text        not null default 'Memories'
                             check (category in ('Campus', 'Travel', 'Hangout', 'Celebration', 'Everyday', 'Memories')),
  media_url      text        not null,
  storage_path   text,
  media_type     text        not null default 'image'
                             check (media_type in ('image', 'video')),
  taken_at       date,
  location       text,
  is_published   boolean     not null default true,
  created_at     timestamptz not null default now()
);

comment on table  public.memories              is 'Photos and videos contributed by friends and family.';
comment on column public.memories.media_url    is 'Public URL returned by Supabase Storage after upload.';
comment on column public.memories.storage_path is 'Object path inside the memorial-media bucket, for moderation.';
comment on column public.memories.is_published is 'Set to false to hide a memory without deleting it.';

-- Newest memories are read first, so index the sort key.
create index if not exists memories_created_at_idx
  on public.memories (created_at desc);

create index if not exists memories_published_idx
  on public.memories (is_published, created_at desc);


-- ---------------------------------------------------------------------------
-- 2. Row Level Security on the table
-- ---------------------------------------------------------------------------

alter table public.memories enable row level security;

-- Anyone may read published memories.
drop policy if exists "Published memories are readable by everyone" on public.memories;
create policy "Published memories are readable by everyone"
  on public.memories
  for select
  to anon, authenticated
  using (is_published = true);

-- Anyone may contribute a memory, but only as a published, non-forged row.
drop policy if exists "Anyone may contribute a memory" on public.memories;
create policy "Anyone may contribute a memory"
  on public.memories
  for insert
  to anon, authenticated
  with check (is_published = true);

-- Deliberately no UPDATE or DELETE policy for anon/authenticated:
-- moderation happens in the dashboard with the service_role key.


-- ---------------------------------------------------------------------------
-- 3. The storage bucket
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'memorial-media',
  'memorial-media',
  true,
  52428800, -- 50 MB
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic',
    'video/mp4', 'video/webm', 'video/quicktime'
  ]
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;


-- ---------------------------------------------------------------------------
-- 4. Storage policies
-- ---------------------------------------------------------------------------

-- Public read access for every object in the bucket.
drop policy if exists "Memorial media is publicly readable" on storage.objects;
create policy "Memorial media is publicly readable"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'memorial-media');

-- Anonymous visitors may upload into the bucket.
drop policy if exists "Anyone may upload memorial media" on storage.objects;
create policy "Anyone may upload memorial media"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'memorial-media');

-- No update/delete policy: uploaded files cannot be overwritten or removed
-- from the client. Use the dashboard for moderation.


-- ---------------------------------------------------------------------------
-- 5. Realtime (optional)
-- ---------------------------------------------------------------------------
-- Uncomment to have new memories appear for everyone without a page refresh.
--
-- alter publication supabase_realtime add table public.memories;
