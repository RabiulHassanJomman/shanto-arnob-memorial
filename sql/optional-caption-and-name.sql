-- ===========================================================================
--  Let a memory stand on its own
-- ===========================================================================
--  Some photographs need no caption, and not every one has a name attached to
--  it. Both columns were NOT NULL with length checks; they are now optional,
--  with the length limits still applied to whatever is actually written.
--
--  Pure ASCII on purpose — see sql/README.md on clipboard encoding.
-- ===========================================================================

alter table public.memories alter column uploader_name drop not null;
alter table public.memories alter column caption       drop not null;

-- Drop whatever the original inline CHECKs were named, without guessing.
do $$
declare c record;
begin
  for c in
    select con.conname
      from pg_constraint con
      join pg_class rel on rel.oid = con.conrelid
      join pg_namespace ns on ns.oid = rel.relnamespace
     where ns.nspname = 'public'
       and rel.relname = 'memories'
       and con.contype = 'c'
       and pg_get_constraintdef(con.oid) ilike any (array['%uploader_name%', '%caption%'])
  loop
    execute format('alter table public.memories drop constraint %I', c.conname);
  end loop;
end $$;

-- Re-apply the limits, but only to values that are actually present.
alter table public.memories
  add constraint memories_uploader_name_len
  check (uploader_name is null or char_length(trim(uploader_name)) between 1 and 80);

alter table public.memories
  add constraint memories_caption_len
  check (caption is null or char_length(trim(caption)) between 1 and 280);

-- Blank strings are the same as absent; store them as null so the page has one
-- thing to check rather than two.
update public.memories set uploader_name = null where trim(coalesce(uploader_name, '')) = '';
update public.memories set caption       = null where trim(coalesce(caption, ''))       = '';

select caption, uploader_name from public.memories order by sort_order nulls last;
