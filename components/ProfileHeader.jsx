"use client";

import { motion } from "framer-motion";
import {
  Camera,
  Compass,
  Infinity as InfinitySign,
  Feather,
  Heart,
  MapPin,
  Music,
  Palette,
} from "lucide-react";
import { memorial as defaultMemorial, profiles as defaultProfiles } from "@/data/memorial";

/** Icons a profile's `details` entry may reference by name. */
const ICONS = { Camera, Compass, Feather, Heart, MapPin, Music, Palette };

const easeOut = [0.22, 1, 0.36, 1];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.14, delayChildren: 0.1 } },
};

const rise = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: easeOut } },
};

export default function ProfileHeader({ settings, profiles }) {
  // Props win when an admin has saved content; otherwise use the bundled copy.
  const memorial = settings ?? defaultMemorial;
  const cards = profiles?.length ? profiles : defaultProfiles;

  return (
    <section id="tributes" className="shell pt-14 md:pt-20">
      {/* Page title */}
      <motion.div
        initial="hidden"
        animate="show"
        variants={container}
        className="mx-auto max-w-3xl text-center"
      >
        <motion.p variants={rise} className="label-caps mb-6 text-muted-deep">
          Our Friends
        </motion.p>

        <motion.h1
          variants={rise}
          className="font-display text-display-lg-mobile text-ink md:text-display-lg lg:text-display-xl"
        >
          {memorial.title}
        </motion.h1>

        <motion.p
          variants={rise}
          className="mx-auto mt-5 max-w-2xl font-body text-body-lg text-muted"
        >
          {memorial.subtitle}
        </motion.p>

        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.9, ease: easeOut, delay: 0.5 }}
          className="mx-auto mt-10 h-px w-16 origin-center bg-muted-light"
        />
      </motion.div>

      {/*
        One surface holding both of them.
        They were friends and they were lost together; an earlier version set a
        dividing rule between the two cards, which drew a line where there
        should not be one. Now it is a single card with two halves.
      */}
      <motion.div
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.18, delayChildren: 0.35 } } }}
        className="tribute-card mt-16 grid grid-cols-1 items-stretch gap-y-4 md:grid-cols-2"
      >
        <TributeCard profile={cards[0]} />
        <TributeCard profile={cards[1]} />
      </motion.div>
    </section>
  );
}

/** True for the infinity sign, however it was typed or pasted. */
function isInfinity(value) {
  return typeof value === "string" && value.trim() === "\u221e";
}

function TributeCard({ profile }) {
  if (!profile) return null;

  return (
    <motion.article
      variants={{
        hidden: { opacity: 0, y: 36 },
        show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: easeOut } },
      }}
      className="flex flex-col items-center px-8 py-12 text-center md:px-10"
    >
      {/* Portrait, framed by a hairline ring */}
      <div className="relative">
        <div className="absolute -inset-1.5 rounded-lg border border-hairline" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={profile.portrait}
          alt={profile.portraitAlt || `Portrait of ${profile.name}`}
          /* A 4:5 upright frame rather than a square: these are standing
             photographs, and a square crop pushed their faces small. */
          className="relative h-56 w-44 rounded-lg object-cover object-top shadow-tribute md:h-72 md:w-56"
          loading="eager"
        />
      </div>

      {/*
        Between `md` and `lg` the columns are narrow enough that "Arnob Datta
        (Chamak)" wraps while "Shanto Deb" does not, which pushed his dates and
        everything under them a line lower than his friend's. Reserve the second
        line only across that range — above `lg` both names fit, and holding the
        space there would just leave a gap.
      */}
      <h2 className="mt-8 font-display text-headline-md text-ink md:min-h-[5rem] lg:min-h-0">
        {profile.name}
      </h2>

      {/*
        The infinity sign is drawn, not typed.
        U+221E sits in Mathematical Operators, which none of the Inter subsets
        we load actually cover — so the character was being rendered by
        whatever fallback font the device happened to have, at a different
        weight and size from the digits beside it, and differently on every
        platform. Drawing it keeps it identical everywhere and lets it take its
        colour and scale from the text around it.
      */}
      <p className="label-caps mt-3 flex items-center justify-center gap-1.5 text-muted-deep">
        <span>{profile.born}</span>
        <span aria-hidden>&ndash;</span>
        {isInfinity(profile.passed) ? (
          <>
            <InfinitySign
              className="h-[1.15em] w-[1.15em] shrink-0"
              strokeWidth={2.4}
              aria-hidden
            />
            <span className="sr-only">onwards</span>
          </>
        ) : (
          <span>{profile.passed}</span>
        )}
      </p>

      <div className="mt-6 h-px w-8 bg-hairline" />

      {profile.quote?.trim() ? (
        <blockquote className="mt-6 max-w-xs font-body text-body-md italic text-muted">
          &ldquo;{profile.quote}&rdquo;
        </blockquote>
      ) : (
        <div className="mt-6" />
      )}

      <dl className="mt-auto flex w-full flex-col items-center gap-1 pt-10">
        {(profile.details ?? []).filter((d) => d.label?.trim()).map((detail) => {
          const Icon = ICONS[detail.icon] ?? MapPin;
          return (
            /*
              Each row reserves two lines' height on wide screens. One card's
              department wraps ("Electrical and Electronic Engineering, CUET")
              while the other's does not, which pushed every row beneath it out
              of step with its neighbour. Reserving the space evens the two
              cards without forcing either line to shrink. Below `md` the cards
              stack, so there is nothing to align against.
            */
            <div
              key={detail.label}
              className="flex items-center justify-center gap-2.5 md:min-h-[2.25rem]"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-muted-deep" aria-hidden />
              <dd className="label-caps text-muted">{detail.label}</dd>
            </div>
          );
        })}
      </dl>

      {/*
        The student ID sits under the department, not as another bullet in the
        list above — it belongs to the university line, not beside it. Quieter
        than the details, and in tabular figures so the digits align across the
        two cards.
      */}
      {profile.studentId?.trim() && (
        <p className="label-caps mt-3 text-muted-light">
          Student ID{" "}
          <span className="tabular-nums tracking-[0.14em] text-muted">
            {profile.studentId}
          </span>
        </p>
      )}
    </motion.article>
  );
}
