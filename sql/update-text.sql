-- ===========================================================================
--  The headline and subtitle
-- ===========================================================================
--  These live in the database, not the code, so they have to be set from here
--  or from the admin panel.
--
--  !! CHECK TWO THINGS BEFORE RUNNING !!
--
--   1. "grew up in the same town" — I took this from both tribute cards
--      reading "Moulovi Bazar, Sylhet". Earlier I wondered whether that had
--      been copied from one card to the other by mistake, and you never
--      confirmed it either way. If they were not both from there, use the
--      second version further down.
--
--   2. "left on the same day" — I inferred this from the video caption,
--      which says Shanto was found after Arnob. That reads like one
--      incident, but I am inferring it, not reporting it.
--
--  Neither is my fact to state. Change or cut anything that is not true.
-- ===========================================================================

update public.site_settings
   set title = 'In Loving Memory of Shanto & Arnob',

       subtitle = 'They grew up in the same town, studied at the same university, and left on the same day. We are keeping them here, so that they stay with us.',

       updated_at = now()
 where id = 1;

select title, subtitle from public.site_settings where id = 1;


-- ===========================================================================
--  If the hometown is not shared, this drops that clause and keeps the rest:
--
--    'They studied at the same university and left on the same day.
--     We are keeping them here, so that they stay with us.'
--
--  If you would rather not state how they died at all:
--
--    'Two lives that ran alongside each other from the beginning.
--     We are keeping them here, so that they stay with us.'
--
--  Plainer, and more openly grieving:
--
--    'We are not ready to speak of them in the past tense.
--     Until we are, they are here.'
--
--  Shortest:
--
--    'They were ours, and they still are.'
-- ===========================================================================
