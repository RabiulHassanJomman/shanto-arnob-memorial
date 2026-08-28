/**
 * ---------------------------------------------------------------------------
 *  The single place to edit who this memorial is for.
 * ---------------------------------------------------------------------------
 *  Everything below is placeholder copy — names were taken from the project
 *  folder, the remaining details are stand-ins. Replace each value with the
 *  real one before sharing this page with anyone.
 *
 *  The database supplies all of this now; it is edited from /admin. What
 *  remains here is the fallback used if the database cannot be reached — so
 *  every value below must be TRUE. It previously held invented dates and
 *  quotes, which would have published false facts about them the first time
 *  Supabase had an outage. Portraits stay blank on purpose: an empty frame is
 *  honest, a stock photograph is not.
 * ---------------------------------------------------------------------------
 */

export const memorial = {
  siteName: "Eternal Bond",
  title: "In Loving Memory of Shanto & Arnob",
  subtitle:
    "They grew up in the same town, studied at the same university, and left on the same day \u2014 12 August 2026. We are keeping them here, so that they stay with us.",
};

export const profiles = [
  {
    id: "shanto",
    name: "Shanto Deb",
    born: "2005",
    passed: "\u221e",
    quote: "",
    portrait: "",
    portraitAlt: "Portrait of Shanto Deb",
    studentId: "2402144",
    details: [
      { icon: "MapPin", label: "Moulovi Bazar, Sylhet" },
      { icon: "Compass", label: "Electrical and Electronic Engineering, CUET" },
    ],
  },
  {
    id: "arnob",
    name: "Arnob Datta (Chamak)",
    born: "2005",
    passed: "\u221e",
    quote: "",
    portrait: "",
    portraitAlt: "Portrait of Arnob Datta",
    studentId: "2404030",
    details: [
      { icon: "MapPin", label: "Moulovi Bazar, Sylhet" },
      { icon: "Compass", label: "Computer Science and Engineering, CUET" },
    ],
  },
];

/** Category tags offered in the upload modal — must match schema.sql. */
export const MEMORY_CATEGORIES = [
  "Campus",
  "Travel",
  "Hangout",
  "Celebration",
  "Everyday",
  "Memories",
];

/**
 * ---------------------------------------------------------------------------
 *  The film, and where else they are kept
 * ---------------------------------------------------------------------------
 *  Links given by their friends. The Facebook and Instagram URLs arrived
 *  wrapped in Facebook's l.php redirector carrying an `fbclid` tracking
 *  parameter; they are stored here unwrapped, so nobody following them from
 *  this page is handed to a tracker on the way.
 * ---------------------------------------------------------------------------
 */

export const documentary = {
  youtubeId: "nWuXEK6F7U8",
  url: "https://youtu.be/nWuXEK6F7U8",
  // maxresdefault does not exist for this upload; sddefault does.
  thumbnail: "https://img.youtube.com/vi/nWuXEK6F7U8/sddefault.jpg",
  title: "In Remembrance of Arnob Datta & Shanto Deb",
  note:
    "The film we made about them \u2014 and the demands we are making of the CUET authorities.",
};

export const elsewhere = [
  {
    label: "Arnob-Shanto Archives",
    detail: "YouTube",
    icon: "youtube",
    url: "https://www.youtube.com/@Arnob_Shanto_Archives",
  },
  {
    label: "Arnob-Shanto Archives",
    detail: "Facebook",
    icon: "facebook",
    url: "https://www.facebook.com/people/Arnob-Shanto-Archives/61593656452344/",
  },
  {
    label: "Arnob-Shanto Archives",
    detail: "Instagram",
    icon: "instagram",
    url: "https://www.instagram.com/arnob_shanto_archives/",
  },
];

/**
 * ---------------------------------------------------------------------------
 *  দাবিসমূহ — the demands made of the CUET authorities
 * ---------------------------------------------------------------------------
 *  Transcribed from the slide in the documentary. These are formal demands
 *  about two students' deaths, so every line must be checked against the
 *  original by someone who wrote them before this page is shared. Transcribing
 *  Bengali from an image is error-prone, and a wrong word here misrepresents
 *  what their friends are asking for.
 * ---------------------------------------------------------------------------
 */

export const demands = {
  heading: "Our Demands",
  headingBn: "\u09a6\u09be\u09ac\u09bf\u09b8\u09ae\u09c2\u09b9",
  note: "What we are asking the CUET authorities to do, so that this does not happen to anyone else.",
  items: [
    "CUET \u09ae\u09c7\u09a1\u09bf\u0995\u09c7\u09b2 \u09b8\u09c7\u09a8\u09cd\u099f\u09be\u09b0\u09c7\u09b0 \u09ae\u09be\u09a8\u09cb\u09a8\u09cd\u09a8\u09df\u09a8 \u098f\u09ac\u0982 \u09a6\u0995\u09cd\u09b7 \u09a1\u09be\u0995\u09cd\u09a4\u09be\u09b0 \u09a8\u09bf\u09df\u09cb\u0997 \u0995\u09b0\u09be",
    "\u09af\u09c7\u0995\u09cb\u09a8\u09cb \u099c\u09b0\u09c1\u09b0\u09bf \u09aa\u09b0\u09bf\u09b8\u09cd\u09a5\u09bf\u09a4\u09bf \u09ae\u09cb\u0995\u09be\u09ac\u09c7\u09b2\u09be\u09b0 \u099c\u09a8\u09cd\u09af \u09ab\u09be\u09df\u09be\u09b0 \u09ac\u09cd\u09b0\u09bf\u0997\u09c7\u09a1\u09c7\u09b0 \u0993 RESCUE TEAM \u098f\u09b0 \u09ac\u09cd\u09af\u09ac\u09b8\u09cd\u09a5\u09be",
    "\u098f\u0995\u099f\u09bf \u09aa\u09c2\u09b0\u09cd\u09a3\u09be\u0999\u09cd\u0997 ICU \u0985\u09cd\u09af\u09be\u09ae\u09cd\u09ac\u09c1\u09b2\u09c7\u09a8\u09cd\u09b8 \u09b8\u0982\u09af\u09cb\u099c\u09a8 \u098f\u09ac\u0982 \u09aa\u09cd\u09b0\u09df\u09cb\u099c\u09a8\u09c7 \u0985\u09cd\u09af\u09be\u09ae\u09cd\u09ac\u09c1\u09b2\u09c7\u09a8\u09cd\u09b8\u09c7\u09b0 \u09b8\u0982\u0996\u09cd\u09af\u09be \u09ac\u09c3\u09a6\u09cd\u09a7\u09bf\u0964",
    "CUET \u09ae\u09c7\u09a1\u09bf\u0995\u09c7\u09b2 \u09b8\u09c7\u09a8\u09cd\u099f\u09be\u09b0\u09c7 \u09b8\u09be\u09aa\u09c7\u09b0 \u0995\u09be\u09ae\u09dc\u09c7\u09b0 \u0985\u09cd\u09af\u09be\u09a8\u09cd\u099f\u09bf\u09ad\u09c7\u09a8\u09ae \u09b8\u09ac\u09b8\u09ae\u09df \u09b8\u0982\u09b0\u0995\u09cd\u09b7\u09bf\u09a4 \u09b0\u09be\u0996\u09be\u0964",
    "\u0995\u09be\u099c\u09c0 \u09a8\u099c\u09b0\u09c1\u09b2 \u0987\u09b8\u09b2\u09be\u09ae \u09b9\u09b2 \u098f\u09ac\u0982 \u09b6\u09bf\u0995\u09cd\u09b7\u0995\u09a6\u09c7\u09b0 \u09a1\u09b0\u09ae\u09bf\u099f\u09b0\u09bf\u09b0 \u09aa\u09c1\u0995\u09c1\u09b0\u09c7\u09b0 \u0997\u09ad\u09c0\u09b0\u09a4\u09be \u09eb \u09ab\u09c1\u099f\u09c7\u09b0 \u09ae\u09a7\u09cd\u09af\u09c7 \u098f\u09a8\u09c7 \u09b8\u09c1\u0987\u09ae\u09bf\u0982 \u09aa\u09c1\u09b2\u09c7\u09b0 \u09ae\u09a4\u09cb \u0995\u09b0\u09c7 \u09ab\u09c7\u09b2\u09be\u0964",
    "\u09b8\u0995\u09b2 \u09aa\u09c1\u0995\u09c1\u09b0\u09c7\u09b0 \u09aa\u09b0\u09cd\u09af\u09be\u09aa\u09cd\u09a4 \u09a8\u09bf\u09b0\u09be\u09aa\u09a4\u09cd\u09a4\u09be \u0993 \u09b0\u0995\u09cd\u09b7\u09a3\u09be\u09ac\u09c7\u0995\u09cd\u09b7\u09a3 \u09ac\u09cd\u09af\u09ac\u09b8\u09cd\u09a5\u09be \u09a8\u09bf\u09b6\u09cd\u099a\u09bf\u09a4 \u0995\u09b0\u09be",
    "\u09aa\u09c1\u0995\u09c1\u09b0\u09c7\u09b0 \u09aa\u09be\u09b6\u09c7 \u09b8\u09b0\u09cd\u09ac\u0995\u09cd\u09b7\u09a3\u09c7\u09b0 \u099c\u09a8\u09cd\u09af \u098f\u0995\u099c\u09a8 \u0986\u09a8\u09b8\u09be\u09b0 \u09a8\u09bf\u09df\u09cb\u0997 \u0995\u09b0\u09be\u0964",
    "\u098f\u09b2\u099c\u09bf\u0987\u09a1\u09bf \u09b8\u09a0\u09bf\u0995\u09ad\u09be\u09ac\u09c7 \u09aa\u09c1\u0995\u09c1\u09b0\u09c7\u09b0 \u09a1\u09bf\u099c\u09be\u0987\u09a8 \u098f\u09ac\u0982 \u09a8\u09bf\u09b0\u09cd\u09ae\u09be\u09a3\u0995\u09be\u099c \u0995\u09b0\u09c7\u099b\u09c7 \u0995\u09bf\u09a8\u09be, \u09b8\u09c7\u099f\u09be \u09b8\u09a0\u09bf\u0995\u09ad\u09be\u09ac\u09c7 \u09a4\u09a6\u09a8\u09cd\u09a4 \u0995\u09b0\u09be",
    "\u09ac\u09bf\u09b6\u09cd\u09ac\u09ac\u09bf\u09a6\u09cd\u09af\u09be\u09b2\u09df\u09c7 \u099a\u09b2\u09ae\u09be\u09a8 \u09b8\u0995\u09b2 \u09a8\u09bf\u09b0\u09cd\u09ae\u09be\u09a3 \u0993 \u09b8\u0982\u09b8\u09cd\u0995\u09be\u09b0\u0995\u09be\u099c \u09a6\u09cd\u09b0\u09c1\u09a4 \u09b8\u09ae\u09cd\u09aa\u09a8\u09cd\u09a8 \u0995\u09b0\u09be, \u09af\u09be\u09a4\u09c7 \u09b6\u09bf\u0995\u09cd\u09b7\u09be\u09b0\u09cd\u09a5\u09c0\u09a6\u09c7\u09b0 \u099a\u09b2\u09be\u099a\u09b2 \u0993 \u09a8\u09bf\u09b0\u09be\u09aa\u09a4\u09cd\u09a4\u09be \u09ac\u09bf\u0998\u09cd\u09a8\u09bf\u09a4 \u09a8\u09be \u09b9\u09df\u0964",
  ],
};
