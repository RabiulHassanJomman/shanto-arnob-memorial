import ProfileHeader from "@/components/ProfileHeader";
import MemorySlideshow from "@/components/MemorySlideshow";
import Documentary from "@/components/Documentary";
import Demands from "@/components/Demands";
import Footer from "@/components/Footer";
import MotionProvider from "@/components/MotionProvider";
import { memorial as fallbackMemorial } from "@/data/memorial";
import { loadMemorial } from "@/lib/supabaseServer";

/**
 * The memorial page — a server component.
 *
 * It used to render in the browser starting from bundled defaults, which meant
 * the first paint showed placeholder portraits and invented captions before the
 * real content arrived a moment later. Everything is now fetched before the
 * page is sent, so the first thing anyone sees is already them.
 */

// Content is edited from /admin, so never serve a cached copy of it.
export const revalidate = 0;

export async function generateMetadata() {
  const { settings } = await loadMemorial();
  const title = settings?.title || fallbackMemorial.title;
  const description = settings?.subtitle || undefined;

  return {
    title,
    description,
    openGraph: { title, description, type: "profile" },
  };
}

export default async function Page() {
  const { settings, profiles, memories } = await loadMemorial();

  const content = settings ?? fallbackMemorial;
  const cards = profiles.map(toDisplayProfile);

  return (
    <MotionProvider>
      <a
        href="#memories"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70]
                   focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to memories
      </a>

      <main className="pb-8">
        <ProfileHeader settings={content} profiles={cards} />
        <MemorySlideshow memories={memories} />
        <Documentary />
        <Demands />
      </main>

      <Footer />
    </MotionProvider>
  );
}

/**
 * Database rows keep hometown and passion as plain columns; the card renders a
 * generic list of icon + label pairs. Bridge the two here.
 */
function toDisplayProfile(row) {
  const details = [];
  if (row.hometown) details.push({ icon: "MapPin", label: row.hometown });
  // A neutral mark: the passion is whatever the caretaker typed, so the icon
  // must not assume a subject the way a camera assumed photography.
  if (row.passion) details.push({ icon: "Compass", label: row.passion });

  return {
    id: row.id,
    name: row.name,
    born: row.born,
    passed: row.passed,
    quote: row.quote,
    studentId: row.studentId,
    portrait: row.portrait,
    portraitAlt: `Portrait of ${row.name}`,
    details,
  };
}
