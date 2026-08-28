-- ===========================================================================
--  Student IDs on the tribute cards
-- ===========================================================================
--  Adds the column and fills in both values. Idempotent — safe to re-run.
-- ===========================================================================

alter table public.site_profiles
  add column if not exists student_id text;

comment on column public.site_profiles.student_id is
  'CUET student ID, shown quietly beneath the department on the tribute card.';

update public.site_profiles set student_id = '2402144' where id = 'shanto';
update public.site_profiles set student_id = '2404030' where id = 'arnob';

select id, name, passion, student_id
  from public.site_profiles
 order by position;
