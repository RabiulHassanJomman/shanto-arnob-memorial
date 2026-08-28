"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  MapPin,
  Pause,
  Play,
  PlayCircle,
} from "lucide-react";

const AUTOPLAY_MS = 6000;
/** Combined drag distance + flick velocity needed to change slide. */
const SWIPE_THRESHOLD = 70;
const easeOut = [0.22, 1, 0.36, 1];

/**
 * Full-width carousel of shared photos and videos.
 *
 * Behaviours worth knowing:
 *  - Photographs advance every few seconds. Auto-play pauses on hover, on
 *    keyboard focus, when the tab is hidden, and for the whole time a video is
 *    the current slide — a film is never cut off part-way, and the gallery
 *    moves on only once it ends.
 *  - Left/right arrow keys navigate when the carousel has focus.
 *  - The thumbnail ribbon keeps the active slide scrolled into view.
 */
export default function MemorySlideshow({ memories = [] }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  /*
   * Whether someone is actually watching the video on this slide.
   *
   * Auto-play used to stop dead on any video slide, waiting for an `ended`
   * event that never arrives if nobody presses play — so the gallery ran
   * through the photographs once and then sat on the video forever. Now an
   * untouched video is treated like a photograph and passed by; one that has
   * been started is left alone until it finishes.
   */
  const [videoEngaged, setVideoEngaged] = useState(false);

  /*
   * The gallery advances on its own, but not for someone who has asked their
   * device to keep things still. They can still start it with the play button
   * if they want it — the preference sets the default, it does not overrule
   * them.
   */
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (reduceMotion) setPlaying(false);
  }, [reduceMotion]);

  const thumbRefs = useRef([]);
  const ribbonRef = useRef(null);
  const count = memories.length;
  /*
   * Clamp during render, never in an effect. The list shrinks the moment a
   * real upload replaces the seed memories (5 -> 1), and an effect corrects
   * the index only *after* a render has already been attempted with the stale
   * one — which crashes on `active.type`. Deriving it here means there is no
   * render in which `active` can be undefined.
   */
  const safeIndex = count === 0 ? 0 : Math.min(index, count - 1);
  const active = memories[safeIndex];

  // Reconcile the stored index so later next/previous arithmetic stays right.
  useEffect(() => {
    if (index !== safeIndex) setIndex(safeIndex);
  }, [index, safeIndex]);

  // Moving to another slide ends whatever was being watched.
  useEffect(() => {
    setVideoEngaged(false);
  }, [safeIndex]);

  const goTo = useCallback(
    (next) => {
      if (count === 0) return;
      setDirection(next > safeIndex ? 1 : -1);
      setIndex(((next % count) + count) % count);
    },
    [count, safeIndex]
  );

  const next = useCallback(() => {
    if (count === 0) return;
    setDirection(1);
    setIndex((i) => (Math.min(i, count - 1) + 1) % count);
  }, [count]);

  const previous = useCallback(() => {
    if (count === 0) return;
    setDirection(-1);
    setIndex((i) => (Math.min(i, count - 1) - 1 + count) % count);
  }, [count]);

  // Auto-advance.
  const isVideoSlide = active?.type === "video";
  const autoplayActive =
    playing &&
    !hovered &&
    !focusWithin &&
    tabVisible &&
    !(isVideoSlide && videoEngaged) &&
    count > 1;

  useEffect(() => {
    if (!autoplayActive) return undefined;
    const timer = setInterval(next, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [autoplayActive, next, safeIndex]);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Centre the active thumbnail in the ribbon. This adjusts the ribbon's own
  // scrollLeft rather than calling scrollIntoView, which would also scroll the
  // page — on mount that would yank the visitor straight past the tributes.
  useEffect(() => {
    const ribbon = ribbonRef.current;
    const thumb = thumbRefs.current[safeIndex];
    if (!ribbon || !thumb) return;

    const target = thumb.offsetLeft - (ribbon.clientWidth - thumb.clientWidth) / 2;
    const maxScroll = ribbon.scrollWidth - ribbon.clientWidth;

    ribbon.scrollTo({
      left: Math.max(0, Math.min(target, maxScroll)),
      behavior: "smooth",
    });
  }, [safeIndex]);

  const onKeyDown = (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      next();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      previous();
    }
  };

  return (
    <section id="memories" className="shell mt-24 md:mt-section-desktop">
      <SectionHeading />

      {count === 0 ? (
        <EmptyState />
      ) : (
        <div
          className="mt-12"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocusWithin(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocusWithin(false);
          }}
        >
          {/* ---------------- Main stage ---------------- */}
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="The days we had"
            tabIndex={0}
            onKeyDown={onKeyDown}
            /*
              The stage holds the media and nothing else. The caption used to
              be laid over the bottom of it, which hid part of every photograph
              and sat directly on top of a video's own controls.
              4:3 on phones, 16:9 above — and `object-contain` throughout, so a
              portrait photograph is shown whole instead of being cropped to
              fill the frame.
            */
            className="group relative aspect-[4/3] w-full overflow-hidden rounded-lg
                       border border-hairline bg-paper-deep shadow-frame sm:aspect-video"
          >
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={active.id}
                custom={direction}
                initial={{ opacity: 0, scale: 1.04, x: direction * 40 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.99, x: direction * -40 }}
                transition={{ duration: 0.7, ease: easeOut }}
                /* Swipe to navigate. Videos keep their own drag-free surface
                   so the scrubber stays usable. */
                drag={active.type === "video" ? false : "x"}
                dragElastic={0.18}
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={(_event, info) => {
                  const throw_ = info.offset.x + info.velocity.x * 0.2;
                  if (throw_ < -SWIPE_THRESHOLD) next();
                  else if (throw_ > SWIPE_THRESHOLD) previous();
                }}
                className="absolute inset-0 cursor-grab active:cursor-grabbing"
              >
                {active.type === "video" ? (
                  <video
                    key={active.url}
                    src={active.url}
                    controls
                    playsInline
                    preload="metadata"
                    onPlay={() => setVideoEngaged(true)}
                    onEnded={() => {
                      setVideoEngaged(false);
                      next();
                    }}
                    className="h-full w-full bg-scrim object-contain"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={active.url}
                    alt={active.caption || "A photograph of them"}
                    className="h-full w-full object-contain"
                    loading="eager"
                  />
                )}

              </motion.div>
            </AnimatePresence>

            {/* ---------------- Controls ---------------- */}
            {count > 1 && (
              <>
                {/*
                  Arrows flank the stage at every size now. They used to be
                  bunched into the top-left corner on phones to avoid the
                  caption that sat over the media; with the caption moved out,
                  the natural position is free again. They stay visible on
                  touch screens, which have no hover to reveal them with.
                */}
                <RoundControl
                  onClick={previous}
                  label="Previous memory"
                  className="absolute left-3 top-1/2 z-10 h-11 w-11 -translate-y-1/2
                             sm:left-6 sm:h-12 sm:w-12 sm:opacity-0
                             sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <ChevronLeft className="h-5 w-5" />
                </RoundControl>

                <RoundControl
                  onClick={next}
                  label="Next memory"
                  className="absolute right-3 top-1/2 z-10 h-11 w-11 -translate-y-1/2
                             sm:right-6 sm:h-12 sm:w-12 sm:opacity-0
                             sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <ChevronRight className="h-5 w-5" />
                </RoundControl>

                <RoundControl
                  onClick={() => setPlaying((p) => !p)}
                  label={playing ? "Pause slideshow" : "Play slideshow"}
                  className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </RoundControl>

              </>
            )}
          </div>

          {/* ---------------- Caption ---------------- */}
          {/*
            Below the media, not over it. Type scales with the viewport so a
            long caption stays readable on a phone without swallowing the
            screen, and the dots live here now rather than on top of a video's
            controls.
          */}
          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: easeOut }}
              className="min-w-0 flex-1"
            >
              <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="label-caps rounded-sm border border-hairline bg-paper-dim px-2 py-0.5 text-muted-deep">
                  {active.category}
                </span>
                {active.takenAt && (
                  <span className="label-caps text-muted">{formatDate(active.takenAt)}</span>
                )}
                {active.location && (
                  <span className="label-caps inline-flex items-center gap-1.5 text-muted">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                    {active.location}
                  </span>
                )}
              </div>

              {active.caption && (
                <h3 className="font-display text-body-lg leading-snug text-ink sm:text-headline-sm">
                  {active.caption}
                </h3>
              )}

              {active.uploader && (
                <p className="mt-1.5 font-body text-body-md text-muted">
                  Shared by {active.uploader}
                </p>
              )}
            </motion.div>

            {count > 1 && (
              <div className="flex shrink-0 items-center gap-2 sm:mt-1">
                {memories.map((memory, i) => (
                  <button
                    key={memory.id}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`Go to memory ${i + 1} of ${count}`}
                    aria-current={i === safeIndex}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      i === safeIndex
                        ? "w-6 bg-muted-deep"
                        : "w-1.5 bg-muted-light hover:bg-muted"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* ---------------- Thumbnail ribbon ---------------- */}
          {count > 1 && (
            <div className="fade-edge-x mt-6">
              <div
                ref={ribbonRef}
                className="hide-scrollbar flex gap-3 overflow-x-auto pb-2"
                role="tablist"
                aria-label="Choose a memory"
              >
                {memories.map((memory, i) => (
                  <button
                    key={memory.id}
                    ref={(el) => (thumbRefs.current[i] = el)}
                    type="button"
                    role="tab"
                    aria-selected={i === safeIndex}
                    aria-label={memory.caption || `Memory ${i + 1}`}
                    onClick={() => goTo(i)}
                    className={`relative h-20 w-28 shrink-0 overflow-hidden rounded transition-all
                                duration-200 sm:h-24 sm:w-36 ${
                                  i === safeIndex
                                    ? "ring-2 ring-ink/40 ring-offset-2 ring-offset-paper"
                                    : "opacity-60 hover:opacity-100"
                                }`}
                  >
                    {memory.type === "video" ? (
                      <>
                        {/*
                          A real frame rather than a blank tile. `preload`
                          fetches only the metadata and opening frames, and the
                          `#t=0.1` fragment asks the browser to seek a fraction
                          of a second in — without it some browsers paint
                          nothing until playback starts.
                        */}
                        <video
                          src={`${memory.url}#t=0.1`}
                          muted
                          playsInline
                          preload="metadata"
                          tabIndex={-1}
                          aria-hidden
                          className="pointer-events-none h-full w-full bg-scrim object-cover"
                        />
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-scrim/20">
                          <PlayCircle
                            className="h-6 w-6 text-on-scrim drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]"
                            aria-hidden
                          />
                        </span>
                      </>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={memory.url}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-4 text-center font-body text-body-md text-muted sm:text-left">
            {safeIndex + 1} of {count} {count === 1 ? "memory" : "memories"}
          </p>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */

function SectionHeading() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.7, ease: easeOut }}
      className="text-center"
    >
      <h2 className="font-display text-headline-md text-ink">The Days We Had</h2>
      <p className="mt-3 font-body text-body-md text-muted">
        Everything we could gather of them. We will keep adding to it.
      </p>
      <div className="mx-auto mt-6 h-px w-12 bg-muted-light" />
    </motion.div>
  );
}

/** Shared circular control used for the arrows and the play/pause toggle. */
function RoundControl({ onClick, label, className = "", children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex h-10 w-10 items-center justify-center rounded-full border
                  border-on-scrim/20 bg-scrim/40 text-on-scrim backdrop-blur-sm
                  transition-all duration-200 hover:border-on-scrim/60 hover:bg-scrim/70
                  ${className}`}
    >
      {children}
    </button>
  );
}

function EmptyState() {
  return (
    <div className="mt-12 flex flex-col items-center justify-center rounded-lg border border-dashed border-hairline bg-paper-raised px-8 py-24 text-center">
      <ImageOff className="h-6 w-6 text-muted-light" aria-hidden />
      <h3 className="mt-6 font-display text-headline-sm text-ink">Nothing here yet</h3>
      <p className="mt-2 max-w-sm font-body text-body-md text-muted">
        Photographs and videos will appear here as we gather them.
      </p>
    </div>
  );
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
