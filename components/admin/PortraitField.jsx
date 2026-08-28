"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ImageUp, Link2, Trash2, UserRound } from "lucide-react";
import {
  MAX_FILE_BYTES,
  buildObjectPath,
  uploadMediaWithProgress,
} from "@/lib/supabaseClient";
import { isHeic, toDisplayableImage } from "@/lib/convertHeic";

/**
 * Portrait picker for a tribute card.
 *
 * Uploads land in the `portraits/` folder of the same bucket the memories use,
 * so there is one place to look and one set of policies to reason about. The
 * URL box stays available underneath for photos that already live somewhere.
 */
export default function PortraitField({ cardId, value, onChange, disabled }) {
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState(null);
  const [showUrl, setShowUrl] = useState(false);
  const [localPreview, setLocalPreview] = useState(null);

  const inputRef = useRef(null);
  const busy = uploading || converting || disabled;

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  async function handleFile(file) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choose an image — JPG, PNG, WEBP or HEIC.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(`That photo is ${formatBytes(file.size)}. The limit is 50 MB.`);
      return;
    }

    setError(null);

    // iPhone portraits arrive as HEIC, which most browsers cannot display.
    if (isHeic(file)) {
      setConverting(true);
      try {
        file = await toDisplayableImage(file);
      } catch (conversionError) {
        setError(conversionError.message);
        setConverting(false);
        return;
      }
      setConverting(false);
    }

    // Show the chosen file straight away; the network can take its time.
    const preview = URL.createObjectURL(file);
    setLocalPreview(preview);
    setUploading(true);
    setProgress(0);

    try {
      const path = buildObjectPath(file, { prefix: "portraits" });
      const { publicUrl } = await uploadMediaWithProgress(file, path, setProgress);
      onChange(publicUrl);
    } catch (uploadError) {
      setError(uploadError.message);
      URL.revokeObjectURL(preview);
      setLocalPreview(null);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const shown = localPreview || value;

  return (
    <div>
      <span className="label-caps mb-2 block text-muted">Portrait</span>

      <div className="flex items-start gap-4">
        {/* Preview */}
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded border border-hairline bg-paper-deep">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <UserRound className="h-6 w-6 text-muted-light" aria-hidden />
            </span>
          )}

          <AnimatePresence>
            {uploading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-scrim/70"
              >
                <span className="label-caps text-on-scrim">{progress}%</span>
                <span className="h-0.5 w-14 overflow-hidden rounded-full bg-on-scrim/30">
                  <motion.span
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.2, ease: "linear" }}
                    className="block h-full bg-on-scrim"
                  />
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Controls */}
        <div className="min-w-0 flex-1">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!busy) handleFile(e.dataTransfer.files?.[0]);
              }}
              className="inline-flex items-center gap-2 rounded border border-hairline px-4 py-2.5
                         label-caps text-muted transition-colors duration-200
                         hover:border-muted hover:text-ink disabled:opacity-40"
            >
              <ImageUp className="h-3.5 w-3.5" aria-hidden />
              {converting ? "Converting" : uploading ? "Uploading" : value ? "Replace photo" : "Upload a photo"}
            </button>

            {value && !uploading && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (localPreview) URL.revokeObjectURL(localPreview);
                  setLocalPreview(null);
                  onChange("");
                }}
                aria-label="Remove portrait"
                className="inline-flex items-center gap-2 rounded border border-hairline px-3 py-2.5
                           label-caps text-muted transition-colors duration-200
                           hover:border-danger/50 hover:text-danger disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>

          <p className="mt-2 font-body text-xs text-muted-light">
            A square photo looks best. Drag one onto the button, or click to browse.
          </p>

          <button
            type="button"
            onClick={() => setShowUrl((open) => !open)}
            className="mt-2 inline-flex items-center gap-1.5 font-body text-xs text-muted underline-offset-2 transition-colors duration-200 hover:text-ink hover:underline"
          >
            <Link2 className="h-3 w-3" aria-hidden />
            {showUrl ? "Hide link field" : "Use a link instead"}
          </button>

          <AnimatePresence>
            {showUrl && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <input
                  id={`portrait-url-${cardId}`}
                  type="url"
                  disabled={busy}
                  value={value ?? ""}
                  onChange={(e) => onChange(e.target.value)}
                  placeholder="https://… or /portraits/name.jpg"
                  className="field-underline mt-2"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <p
              role="alert"
              className="mt-3 flex items-start gap-2 font-body text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>{error}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
