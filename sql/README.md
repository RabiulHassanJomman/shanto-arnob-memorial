# Database scripts

Run in this order against a fresh Supabase project. Everything here has
already been applied to the live project — this folder is the record of how
the schema got to where it is.

| # | File | What it does |
|---|------|--------------|
| 1 | `schema.sql` | `memories` table, `memorial-media` bucket, first policies |
| 2 | `schema-admin.sql` | Moderation status, `admins` allowlist, `is_admin()`, editable site content |
| 3 | `schema-admin-only.sql` | Closes public contributions — admins only from here |
| 4 | `add-student-id.sql` | `student_id` on the tribute cards |
| 5 | `add-sort-order.sql` | `sort_order`, so the gallery can be arranged by hand |

## Already applied, kept only as history

These changed content rather than structure. **Do not re-run them** — each is
superseded by something later, and two would put back text that has since been
corrected.

| File | Why not to run it |
|------|-------------------|
| `update-text.sql` | Sets an older subtitle, without the date |
| `update-subtitle-date.sql` | Superseded by `fix-subtitle-dash.sql` |
| `fix-subtitle-dash.sql` | Already applied. Repaired an em dash that `pbcopy` mangled |
| `fix-memories.sql` | Half-applied housekeeping; still contains a name placeholder |

## A note on encoding

`fix-subtitle-dash.sql` is deliberately pure ASCII and builds its em dash with
`chr(8212)` inside Postgres. An earlier version carried the character directly
and macOS `pbcopy`, without a UTF-8 locale, re-read it as Mac Roman — so what
reached the SQL editor was already corrupted. Build non-ASCII characters in
Postgres rather than pasting them.
