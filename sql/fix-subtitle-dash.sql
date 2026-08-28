-- ===========================================================================
--  Repair the mangled dash in the subtitle
-- ===========================================================================
--  The em dash arrived as three junk characters. The SQL that set it was a
--  UTF-8 file, but macOS's pbcopy re-read it as Mac Roman on the way to the
--  clipboard, so what got pasted into Supabase was already broken.
--
--  This file is pure ASCII. chr(8212) is the em dash, built inside Postgres,
--  so no clipboard, editor or terminal can corrupt it in transit.
-- ===========================================================================

update public.site_settings
   set subtitle = 'They grew up in the same town, studied at the same university, '
                  || 'and left on the same day '
                  || chr(8212)
                  || ' 12 August 2026. We are keeping them here, so that they stay with us.',
       updated_at = now()
 where id = 1;

-- Should print 8212. Anything else means the dash is still wrong.
select subtitle,
       ascii(substring(subtitle from position(' 12 August' in subtitle) - 1 for 1)) as dash_codepoint
  from public.site_settings
 where id = 1;
