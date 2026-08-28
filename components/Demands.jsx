import { demands } from "@/data/memorial";

/**
 * দাবিসমূহ — what their friends are asking of the CUET authorities.
 *
 * Written as text rather than shown as the slide from the film. An image of a
 * list cannot be read by a screen reader, cannot be found by a search engine,
 * cannot be copied into a message, and cannot be quoted by anyone reporting on
 * it. Demands that nobody can cite are demands that are easy to ignore.
 *
 * `lang="bn"` on the Bengali so assistive technology reads it as Bengali
 * rather than sounding it out as English, and so the browser applies Bengali
 * line-breaking rules.
 */
export default function Demands() {
  return (
    <section id="demands" className="shell mt-24 md:mt-section-desktop">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <h2 className="font-display text-headline-md text-ink">{demands.heading}</h2>
          <p lang="bn" className="mt-2 font-bengali text-headline-sm text-muted-deep">
            {demands.headingBn}
          </p>
          <p className="mx-auto mt-4 max-w-xl font-body text-body-md text-muted">
            {demands.note}
          </p>
          <div className="mx-auto mt-6 h-px w-12 bg-muted-light" />
        </div>

        <ol className="mt-12 space-y-px overflow-hidden rounded-lg border border-hairline bg-paper-raised">
          {demands.items.map((item, i) => (
            <li
              key={i}
              className="flex gap-4 border-b border-hairline px-5 py-4 last:border-b-0 sm:gap-5 sm:px-7 sm:py-5"
            >
              <span
                aria-hidden
                className="mt-0.5 shrink-0 font-body text-body-md tabular-nums text-muted-light"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <p
                lang="bn"
                className="font-bengali text-body-md leading-relaxed text-ink sm:text-body-lg"
              >
                {item}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
