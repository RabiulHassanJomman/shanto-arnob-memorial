"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

/**
 * Single transient notification, anchored bottom-centre on mobile and
 * bottom-right on desktop. Dismisses itself after `duration` ms.
 */
export default function Toast({ toast, onDismiss, duration = 5000 }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => onDismiss?.(), duration);
    return () => clearTimeout(timer);
  }, [toast, duration, onDismiss]);

  const isError = toast?.variant === "error";
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-4 bottom-6 z-[60] mx-auto flex max-w-sm items-start gap-3
                     rounded-lg border border-hairline bg-paper-raised px-5 py-4 shadow-modal
                     sm:inset-x-auto sm:right-8 sm:mx-0"
        >
          <Icon
            className={`mt-0.5 h-4 w-4 shrink-0 ${isError ? "text-danger" : "text-muted-deep"}`}
            aria-hidden
          />

          <div className="min-w-0 flex-1">
            <p className="font-body text-body-md font-medium text-ink">{toast.title}</p>
            {toast.description && (
              <p className="mt-1 font-body text-body-md text-muted">{toast.description}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onDismiss?.()}
            aria-label="Dismiss notification"
            className="shrink-0 rounded p-1 text-muted-light transition-colors duration-200 hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
