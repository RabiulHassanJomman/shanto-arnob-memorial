/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./data/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ---------------------------------------------------------------
        //  Achromatic. There is no accent hue anywhere on the memorial —
        //  the only colour on the page is Shanto and Arnob themselves.
        //
        //  The neutrals are warm rather than cool: their photographs were
        //  taken in Bangladeshi afternoon light, against a pink wall and in
        //  a red panjabi, and the earlier green-cast ground made warm skin
        //  read sallow.
        // ---------------------------------------------------------------
        paper: {
          DEFAULT: "#F5F4F1", // ground — mourning white, faintly warm
          raised: "#FBFAF8",  // the tribute card
          dim: "#EEEDE9",     // recessed bands
          deep: "#E6E4DF",    // skeletons, empty frames, progress tracks
        },
        ink: {
          DEFAULT: "#232221", // primary type — near-black, never pure
          soft: "#3A3835",
        },
        muted: {
          DEFAULT: "#6E6B66", // secondary text            (4.8:1 on paper)
          deep: "#55524D",    // small-caps labels, dates  (7.1:1 on paper)
          light: "#9C9892",   // rules, marks, quiet strokes
        },
        hairline: "#E2DFDA",

        // Fixed regardless of theme. These sit ON TOP of photographs — a
        // caption over an image needs a dark scrim and light text whether the
        // page around it is light or dark, so they must not flip.
        scrim: "#141312",
        "on-scrim": "#F2F0EC",

        // Status colours, admin area only. They never appear on the
        // memorial, where their job — telling two states apart at a glance —
        // does not exist.
        amber: {
          DEFAULT: "#8A7231",
          deep: "#6B571F",
        },
        danger: "#9E4B45",
      },
      fontFamily: {
        display: ["var(--font-playfair)", "Playfair Display", "Georgia", "serif"],
        body: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        bengali: [
          "var(--font-bengali)",
          "Noto Sans Bengali",
          "Bangla Sangam MN",
          "Vrinda",
          "sans-serif",
        ],
      },
      fontSize: {
        "display-xl": ["64px", { lineHeight: "68px", letterSpacing: "-0.02em", fontWeight: "600" }],
        "display-lg": ["48px", { lineHeight: "56px", letterSpacing: "-0.01em", fontWeight: "600" }],
        "display-lg-mobile": ["32px", { lineHeight: "40px", fontWeight: "600" }],
        "headline-md": ["32px", { lineHeight: "40px", fontWeight: "500" }],
        "headline-sm": ["24px", { lineHeight: "32px", fontWeight: "500" }],
        "body-lg": ["18px", { lineHeight: "28px", fontWeight: "400" }],
        "body-md": ["16px", { lineHeight: "24px", fontWeight: "400" }],
        "label-caps": ["12px", { lineHeight: "16px", letterSpacing: "0.1em", fontWeight: "600" }],
      },
      borderRadius: {
        sm: "0.125rem",
        DEFAULT: "0.25rem",
        md: "0.375rem",
        lg: "0.5rem",
        xl: "0.75rem",
      },
      spacing: {
        gutter: "24px",
        "section-mobile": "64px",
        "section-desktop": "120px",
      },
      maxWidth: {
        container: "1120px",
      },
      boxShadow: {
        // Depth via diffusion, never weight.
        tribute: "0px 4px 20px rgba(35, 34, 33, 0.05)",
        "tribute-lift": "0px 12px 40px rgba(35, 34, 33, 0.09)",
        frame: "0px 8px 32px rgba(35, 34, 33, 0.11)",
        modal: "0px 24px 64px rgba(35, 34, 33, 0.20)",
      },
      transitionDuration: {
        200: "200ms",
      },
      keyframes: {
        "gold-sweep": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
      },
    },
  },
  plugins: [],
};
