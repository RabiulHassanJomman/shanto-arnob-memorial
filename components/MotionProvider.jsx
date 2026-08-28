"use client";

import { MotionConfig } from "framer-motion";

/**
 * Makes every animation on the page defer to the visitor's system
 * "reduce motion" setting. Lives in its own client component so the page
 * around it can stay a server component and render real content immediately.
 */
export default function MotionProvider({ children }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
