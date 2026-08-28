import { Inter, Noto_Sans_Bengali, Playfair_Display } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

/**
 * Bengali needs its own face: Playfair Display and Inter are loaded with the
 * Latin subset only and cannot draw the script at all — every character would
 * fall back to whatever the device happened to have, at a different weight and
 * size on every phone.
 */
const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600"],
  variable: "--font-bengali",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

// Per-page metadata (app/page.js) fills in the real title and description from
// the database. This is only the fallback for routes that set none.
export const metadata = {
  title: "In Loving Memory",
};

export const viewport = {
  themeColor: "#F5F4F1",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable} ${notoBengali.variable}`}>
      <body className="min-h-screen bg-paper font-body text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
