# In Loving Memory of Shanto & Arnob

A memorial for Shanto Deb and Arnob Datta (Chamak), two CUET students who died
on 12 August 2026. Built by their friends.

The page carries their photographs, the documentary made about them, and the
demands being made of the CUET authorities.

---

## Running it

```bash
npm install
```

```bash
npm run dev
```

Needs `.env.local` with your Supabase project URL and its browser-safe key.
Copy `.env.local.example` and fill in the two values from **Project Settings →
API**. Either key name works:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...   # newer projects
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...               # older projects
```

Never the `service_role` key — the browser can read whatever is in this file.

Database scripts and the order to run them are in [`sql/`](sql/README.md).

---

## What is where

```
app/
  page.js              The memorial. A server component: content is fetched
                       before the HTML is sent, so nothing flashes on load.
  layout.js            Playfair Display, Inter, Noto Sans Bengali
  icon.svg             Tab icon
  admin/page.js        Caretaker dashboard
components/
  ProfileHeader.jsx    Title, date, and the two of them on one card
  MemorySlideshow.jsx  The gallery
  Documentary.jsx      The film, played in place
  Demands.jsx          দাবিসমূহ
  Footer.jsx           Where else they are kept
  BrandIcon.jsx        YouTube / Facebook / Instagram marks, inlined
  MotionProvider.jsx   Honours the visitor's reduce-motion setting
  Toast.jsx            Admin notifications
components/admin/
  AdminLogin.jsx       Email and password
  MemoryTable.jsx      Review queue and archive; drag or arrows to reorder
  MemoryEditor.jsx     Add or edit one memory
  MediaField.jsx       Upload a photo or video
  SiteEditor.jsx       Page text and the tribute cards
  PortraitField.jsx    Upload a portrait
lib/
  supabaseClient.js    Browser client, uploads with real progress
  supabaseServer.js    Server-render reads
  adminApi.js          Auth, moderation, ordering, site content
data/memorial.js       Fallbacks, the film, the links, the demands
```

---

## The admin area

`/admin`. Sign in with the account on the `admins` allowlist.

| Tab | For |
| --- | --- |
| Review queue | Left over from when visitors could contribute — nothing new arrives here now |
| All memories | Add, edit, hide, delete, reorder |
| Page content | Headline, subtitle, both tribute cards |

**Visitors cannot contribute.** Public insert was revoked in
`schema-admin-only.sql`; only signed-in admins can write anything.

**The login form is not the security.** Every write policy calls `is_admin()`,
which checks the allowlist against `auth.uid()`. A signed-in account that is not
on that list can log in and change nothing. This matters because the app is
entirely client-side — the API key is visible in the page source, so any rule
enforced only in React could be bypassed by talking to the database directly.

---

## Decisions worth knowing

**The palette is achromatic.** Warm near-white ground, warm near-black text,
grey rules — no accent hue anywhere. The only colour on the page is Shanto and
Arnob. An earlier version used sage green, justified as funeral greenery, but
that association is European and means nothing in Bengali mourning custom; it
was decoration pretending to be meaning.

**Photo overlays use `scrim` / `on-scrim`, not `ink` / `paper`.** A caption over
a photograph needs a dark veil and light text regardless of the page's theme.
Those two tokens deliberately do not follow the palette.

**The gallery advances every 5s**, but pauses on hover, on keyboard focus, when
the tab is hidden, and for as long as a video is actually being watched. An
untouched video is passed by like a photograph — otherwise the gallery reached
it and stopped forever, waiting for an `ended` event that never came.

**The documentary is a facade, not an embed.** The poster and a play button are
all that load until someone presses play. A permanent iframe would pull
YouTube's scripts and cookies for every visitor, including families who came
only to look at the photographs.

**Bengali needs its own face.** Playfair Display and Inter are Latin-only and
cannot draw the script at all. Noto Sans Bengali loads alongside them for the
demands.

**Ordering falls back safely.** The gallery sorts by `sort_order`, but if that
column is missing it silently reverts to newest-first. A pending migration must
never blank the memorial.

---

## Still open

- **The nine demands were transcribed from a screenshot** and have not been
  checked against the original by anyone who wrote them.
- **Leftover test rows** in `memories`: two credited to `stranger`, and one
  captioned "this is a caption". Fix or delete them in `/admin`.
- **`portraits/probe.png`** in Storage — a 67-byte test file.
- **Both quote fields are empty**, so the tribute cards render without one.
- **"Eternal Bond"** is an invented name still sitting in `site_settings` and on
  the admin login screen. No visitor sees it.
