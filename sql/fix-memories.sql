-- ===========================================================================
--  Housekeeping: hide the pond video, correct the credits, clear my test rows
-- ===========================================================================
--  Run in the Supabase SQL Editor. Read each block before running it — the
--  third one deletes rows.
-- ===========================================================================


-- ---------------------------------------------------------------------------
-- 1. Hide the pond video
-- ---------------------------------------------------------------------------
--  'rejected' means hidden from the site. Nothing is deleted: the video and
--  its file stay in place, and setting this back to 'approved' brings it back.

update public.memories
   set status      = 'rejected',
       reviewed_at = now()
 where media_type = 'video'
   and caption ilike '%pond incident%';


-- ---------------------------------------------------------------------------
-- 2. Replace the "stranger" credits
-- ---------------------------------------------------------------------------
--  "stranger" is left over from my security tests — it was never a real name.
--  Put the right one in the quotes below before running this.

update public.memories
   set uploader_name = 'PUT THE REAL NAME HERE'
 where uploader_name = 'stranger';


-- ---------------------------------------------------------------------------
-- 3. Delete the rows I created while testing
-- ---------------------------------------------------------------------------
--  These are mine, not yours. Check the list first if you like:
--
--    select caption, uploader_name, status from public.memories
--     where caption in ('pre-lockdown check', 'lockdown check',
--                       'Policy test - safe to delete');

delete from public.memories
 where caption in ('pre-lockdown check', 'lockdown check', 'Policy test - safe to delete');


-- ---------------------------------------------------------------------------
-- 4. See where things stand
-- ---------------------------------------------------------------------------

select caption, uploader_name, media_type, status
  from public.memories
 order by created_at desc;


-- ===========================================================================
--  Not included on purpose:
--
--   * 'this is a caption'  — credited to Jomman, so it looks like yours rather
--                            than mine. Delete it yourself if it was a test:
--
--       delete from public.memories where caption = 'this is a caption';
--
--   * portraits/probe.png  — a 67-byte pixel I uploaded. Remove it from
--                            Storage -> memorial-media -> portraits.
-- ===========================================================================
