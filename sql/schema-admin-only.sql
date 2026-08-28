-- ===========================================================================
--  Eternal Bond — close public contributions
-- ===========================================================================
--  Run AFTER schema.sql and schema-admin.sql. Idempotent.
--
--  From here on only signed-in admins may add memories or upload files.
--  Visitors can still read the memorial; they simply cannot write to it.
--
--  Hiding the "Share a Memory" button is not what stops people — the API key
--  is visible in the page source, so anyone could POST directly. These two
--  policy changes are the part that actually closes it.
-- ===========================================================================


-- ---------------------------------------------------------------------------
-- 1. No more public submissions to the memories table
-- ---------------------------------------------------------------------------

drop policy if exists "Anyone may submit a memory for review" on public.memories;
drop policy if exists "Anyone may contribute a memory"        on public.memories;

-- Admin insert / update / delete policies from schema-admin.sql stay as they
-- are. Public SELECT of approved memories also stays — the site must render.


-- ---------------------------------------------------------------------------
-- 2. No more public uploads to storage
-- ---------------------------------------------------------------------------

drop policy if exists "Anyone may upload memorial media" on storage.objects;
drop policy if exists "Admins may upload memorial media"  on storage.objects;

create policy "Admins may upload memorial media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'memorial-media' and public.is_admin());

-- Public read stays: visitors have to be able to see the photographs.
--   "Memorial media is publicly readable"  (from schema.sql)


-- ---------------------------------------------------------------------------
-- 3. Check it worked
-- ---------------------------------------------------------------------------
-- Every row below should be an admin-only or read-only policy. There must be
-- no INSERT policy granted to `anon`.
--
-- select tablename, policyname, roles, cmd
--   from pg_policies
--  where (schemaname = 'public'  and tablename = 'memories')
--     or (schemaname = 'storage' and tablename = 'objects')
--  order by tablename, cmd, policyname;


-- ===========================================================================
--  To let visitors contribute again later, re-create the two policies:
--
--   create policy "Anyone may submit a memory for review"
--     on public.memories for insert to anon, authenticated
--     with check (status = 'pending');
--
--   create policy "Anyone may upload memorial media"
--     on storage.objects for insert to anon, authenticated
--     with check (bucket_id = 'memorial-media');
-- ===========================================================================
