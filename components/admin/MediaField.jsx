"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, FileVideo, ImageIcon, Link2, UploadCloud, X } from "lucide-react";
import {
  MAX_FILE_BYTES,
  buildObjectPath,
  detectMediaType,
  uploadMediaWithProgress,
} from "@/lib/supabaseClient";
import { isHeic, toDisplayableImage } from "@/lib/convertHeic";

/**
 * Photo or video picker for a memory.
 *
 * Since visitors can no longer contribute, this is the only route by which
 * media reaches the site — so it takes a real file rather than asking for a
 * URL. Pasting a link stays available for media hosted elsewhere.
 */
export default function MediaField({ url, mediaType, onChange, disabled }) {
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState(null);
  const [showUrl, setShowUrl] = useState(false);
  const [localPreview, setLocalPreview] = useState(null);
  const [localIsVideo, setLocalIsVideo] = useState(false);
  const [fileName, setFileName] = useState(null);

  const inputRef = useRef(null);
  const busy = uploading || converting || disabled;

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  async function handleFile(file) {
    if (!file) return;

    const isMedia = file.type.startsWith("image/") || file.type.startsWith("video/");
    if (!isMedia) {
      setError("Choose an image or a video.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(`That file is ${formatBytes(file.size)}. The limit is 50 MB.`);
      return;
    }

    setError(null);

    // An iPhone photo arrives as HEIC, which most browsers cannot display.
    // Convert before anything else so only a viewable file is ever stored.
    if (isHeic(file)) {
      setConverting(true);
      setFileName(file.name);
      try {
        file = await toDisplayableImage(file);
      } catch (conversionError) {
        setError(conversionError.message);
        setFileName(null);
        setConverting(false);
        return;
      }
      setConverting(false);
    }

    setFileName(file.name);
    setLocalIsVideo(file.type.startsWith("video/"));
    const preview = URL.createObjectURL(file);
    setLocalPreview(preview);
    setUploading(true);
    setProgress(0);

    try {
      const path = buildObjectPath(file);
      const { publicUrl } = await uploadMediaWithProgress(file, path, setProgress);
      onChange({ url: publicUrl, mediaType: detectMediaType(file), storagePath: path });
    } catch (uploadError) {
      setError(uploadError.message);
      URL.revokeObjectURL(preview);
      setLocalPreview(null);
      setFileName(null);
      setLocalIsVideo(false);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const shown = localPreview || url;
  const isVideo = mediaType === "video";

  return (
    <div>
      <span className="label-caps mb-2 block text-muted">Photo or video</span>

      {!shown ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!busy) handleFile(e.dataTransfer.files?.[0]);
          }}
          className="flex w-full flex-col items-center justify-center gap-3 rounded border
                     border-dashed border-hairline bg-paper-raised px-6 py-9
                     transition-colors duration-200 hover:border-muted disabled:opacity-50"
        >
          <UploadCloud className="h-6 w-6 text-muted-deep" aria-hidden />
          <span className="font-body text-body-md text-ink">
            {converting ? "Converting the photo\u2026" : "Drag a file here, or click to browse"}
          </span>
          <span className="label-caps text-muted-light">
            JPG · PNG · HEIC · MP4 · WEBM — up to 50 MB
          </span>
        </button>
      ) : (
        <div className="flex items-center gap-4 rounded border border-hairline bg-paper-raised p-3">
          <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded bg-paper-deep">
            {/*
              A video has to be drawn by a <video> element. It was previously
              handed to an <img>, which cannot decode one — so choosing a video
              showed an empty frame instead of a preview.
            */}
            {localIsVideo || isVideo ? (
              <video
                src={localPreview ? shown : `${shown}#t=0.1`}
                muted
                playsInline
                preload="metadata"
                tabIndex={-1}
                aria-hidden
                className="pointer-events-none h-full w-full bg-scrim object-cover"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shown} alt="" className="h-full w-full object-cover" />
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
                  <span className="h-0.5 w-16 overflow-hidden rounded-full bg-on-scrim/30">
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

          <div className="min-w-0 flex-1">
            <p className="truncate font-body text-body-md text-ink">
              {fileName ?? "Current media"}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 font-body text-xs text-muted">
              {isVideo ? (
                <FileVideo className="h-3 w-3" aria-hidden />
              ) : (
                <ImageIcon className="h-3 w-3" aria-hidden />
              )}
              {isVideo ? "Video" : "Image"}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (localPreview) URL.revokeObjectURL(localPreview);
              setLocalPreview(null);
              setFileName(null);
              setLocalIsVideo(false);
              onChange({ url: "", mediaType: "image", storagePath: null });
            }}
            aria-label="Remove media"
            className="shrink-0 rounded p-2 text-muted transition-colors duration-200
                       hover:bg-paper-deep hover:text-danger disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        className="sr-only"
        disabled={busy}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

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
              type="url"
              disabled={busy}
              value={url ?? ""}
              onChange={(e) => onChange({ url: e.target.value, mediaType, storagePath: null })}
              placeholder="https://…"
              className="field-underline mt-2"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <p role="alert" className="mt-3 flex items-start gap-2 font-body text-xs text-danger">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
