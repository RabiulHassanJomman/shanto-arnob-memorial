"use client";

import { useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { documentary } from "@/data/memorial";

/**
 * The film.
 *
 * The links to their channel and pages used to sit under this section; they
 * are the last thing on the page now, in the footer.
 *
 * The player is a facade: the poster and a play button are all that render
 * until someone actually presses play, at which point the real embed loads and
 * starts. A permanent embed would pull YouTube's scripts and cookies for every
 * person who opens the memorial — including families who came only to look at
 * the photographs — so nothing from Google is requested until it is asked for.
 *
 * The embed uses youtube-nocookie.com, and `rel=0` keeps the end-of-video
 * suggestions to this channel rather than whatever the algorithm offers.
 */
export default function Documentary() {
  const [playing, setPlaying] = useState(false);

  return (
    <section id="film" className="shell mt-24 md:mt-section-desktop">
      <div className="text-center">
        <h2 className="font-display text-headline-md text-ink">The Documentary</h2>
        <p className="mt-3 font-body text-body-md text-muted">{documentary.note}</p>
        <div className="mx-auto mt-6 h-px w-12 bg-muted-light" />
      </div>

      <div className="mx-auto mt-12 max-w-3xl overflow-hidden rounded-lg border border-hairline bg-paper-raised shadow-frame">
        <div className="relative aspect-video w-full overflow-hidden bg-scrim">
          {playing ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${documentary.youtubeId}?autoplay=1&rel=0`}
              title={documentary.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Play the documentary: ${documentary.title}`}
              className="group absolute inset-0 h-full w-full"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={documentary.thumbnail}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-scrim/25 transition-colors duration-200 group-hover:bg-scrim/35">
                <span
                  className="flex h-16 w-16 items-center justify-center rounded-full border
                             border-on-scrim/30 bg-scrim/50 backdrop-blur-sm transition-transform
                             duration-200 group-hover:scale-105"
                >
                  <Play className="ml-0.5 h-6 w-6 text-on-scrim" fill="currentColor" aria-hidden />
                </span>
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5">
          <p className="min-w-0 font-display text-body-lg leading-snug text-ink sm:text-headline-sm">
            {documentary.title}
          </p>
          <a
            href={documentary.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex shrink-0 items-center gap-1.5 label-caps text-muted transition-colors duration-200 hover:text-ink"
          >
            <span className="hidden sm:inline">Open on YouTube</span>
            <span className="sm:hidden">YouTube</span>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </a>
        </div>
      </div>

    </section>
  );
}
