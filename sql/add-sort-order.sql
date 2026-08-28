-- ===========================================================================
--  Custom ordering for the memories
-- ===========================================================================
--  Run in the Supabase SQL Editor. Idempotent.
--
--  Until now the gallery was fixed to newest-first. This lets a caretaker put
--  them in whatever order they choose — so the pond video need not open the
--  gallery unless that is wanted.
-- ===========================================================================

alter table public.memories
  add column if not exists sort_order int;

comment on column public.memories.sort_order is
  'Lower numbers appear first. Set from /admin; ties fall back to created_at.';

-- Seed from the order they are in today, so nothing jumps the first time.
with ranked as (
  select id, row_number() over (order by created_at desc) as rn
    from public.memories
)
update public.memories m
   set sort_order = r.rn
  from ranked r
 where m.id = r.id
   and m.sort_order is null;

create index if not exists memories_sort_idx
  on public.memories (sort_order nulls last, created_at desc);

select caption, sort_order from public.memories order by sort_order nulls last, created_at desc;
