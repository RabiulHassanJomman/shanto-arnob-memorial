-- ===========================================================================
--  Fold the date into the subtitle
-- ===========================================================================
--  The date used to sit on its own line beneath the subtitle, where it read as
--  a label rather than as part of the sentence. In the sentence it needs no
--  explaining.
--
--  Or do it by hand: /admin -> Page content -> Subtitle -> Save everything.
-- ===========================================================================

update public.site_settings
   set subtitle = 'They grew up in the same town, studied at the same university, and left on the same day — 12 August 2026. We are keeping them here, so that they stay with us.',
       updated_at = now()
 where id = 1;

select subtitle from public.site_settings where id = 1;
