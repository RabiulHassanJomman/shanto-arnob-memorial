"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Loader2, X } from "lucide-react";
import { MEMORY_CATEGORIES } from "@/data/memorial";
import MediaField from "@/components/admin/MediaField";

const easeOut = [0.22, 1, 0.36, 1];

const BLANK = {
  uploaderName: "",
  caption: "",
  category: "Memories",
  location: "",
  takenAt: "",
  mediaUrl: "",
  mediaType: "image",
  storagePath: null,
  status: "approved",
};

/**
 * Edit an existing memory, or add a new one by pasting a media URL.
 *
 * Adding by URL rather than by file upload keeps this modal simple: the admin
 * can point at anything already in the storage bucket, or any public image.
 */
export default function MemoryEditor({ open, memory, onClose, onSave }) {
  const isNew = !memory;
  const [form, setForm] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBusy(false);
    setForm(
      memory
        ? {
            uploaderName: memory.uploader ?? "",
            caption: memory.caption ?? "",
            category: memory.category ?? "Memories",
            location: memory.location ?? "",
            takenAt: memory.takenAt ?? "",
            mediaUrl: memory.url ?? "",
            mediaType: memory.type ?? "image",
            storagePath: memory.storagePath ?? null,
            status: memory.status ?? "approved",
          }
        : BLANK
    );
  }, [open, memory]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    // Only the photograph itself is required. A picture can speak without a
    // caption, and not every one has a name to put against it.
    if (isNew && !form.mediaUrl.trim()) return setError("Add a photo or video first.");

    setBusy(true);
    setError(null);
    try {
      await onSave(form, isNew);
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !busy && onClose?.()}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={isNew ? "Add a memory" : "Edit memory"}
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.3, ease: easeOut }}
            className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden
                       rounded-t-lg border border-hairline bg-paper shadow-modal sm:rounded-lg"
          >
            <div className="flex items-start justify-between gap-6 border-b border-hairline px-6 py-5">
              <h2 className="font-display text-headline-sm text-ink">
                {isNew ? "Add a memory" : "Edit memory"}
              </h2>
              <button
                type="button"
                onClick={() => !busy && onClose?.()}
                disabled={busy}
                aria-label="Close"
                className="rounded p-2 text-muted transition-colors duration-200 hover:bg-paper-deep hover:text-ink disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
                <Field label="Caption" htmlFor="ed-caption" hint="optional">
                  <textarea
                    id="ed-caption"
                    rows={2}
                    maxLength={280}
                    disabled={busy}
                    value={form.caption}
                    onChange={(e) => setForm({ ...form, caption: e.target.value })}
                    className="field-underline resize-none"
                  />
                </Field>

                <Field label="Shared by" htmlFor="ed-uploader" hint="optional">
                  <input
                    id="ed-uploader"
                    type="text"
                    maxLength={80}
                    disabled={busy}
                    value={form.uploaderName}
                    onChange={(e) => setForm({ ...form, uploaderName: e.target.value })}
                    className="field-underline"
                  />
                </Field>

                <Field label="Category">
                  <div className="flex flex-wrap gap-2 pt-1">
                    {MEMORY_CATEGORIES.map((category) => (
                      <button
                        key={category}
                        type="button"
                        disabled={busy}
                        onClick={() => setForm({ ...form, category })}
                        className={`label-caps rounded border px-3 py-1.5 transition-all duration-200 ${
                          form.category === category
                            ? "border-muted bg-ink/5 text-ink"
                            : "border-hairline text-muted hover:border-muted hover:text-ink"
                        } disabled:opacity-50`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </Field>

                <div className="grid gap-6 sm:grid-cols-2">
                  <Field label="Place" htmlFor="ed-location">
                    <input
                      id="ed-location"
                      type="text"
                      maxLength={80}
                      disabled={busy}
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      className="field-underline"
                    />
                  </Field>

                  <Field label="Date taken" htmlFor="ed-date">
                    <input
                      id="ed-date"
                      type="date"
                      disabled={busy}
                      value={form.takenAt ?? ""}
                      onChange={(e) => setForm({ ...form, takenAt: e.target.value })}
                      className="field-underline"
                    />
                  </Field>
                </div>

                {isNew && (
                  <MediaField
                    url={form.mediaUrl}
                    mediaType={form.mediaType}
                    disabled={busy}
                    onChange={({ url, mediaType, storagePath }) =>
                      setForm((current) => ({
                        ...current,
                        mediaUrl: url,
                        mediaType,
                        storagePath,
                      }))
                    }
                  />
                )}

                <Field label="Visibility">
                  <div className="flex flex-wrap gap-2 pt-1">
                    {[
                      ["approved", "On the site"],
                      ["pending", "Awaiting review"],
                      ["rejected", "Hidden"],
                    ].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        disabled={busy}
                        onClick={() => setForm({ ...form, status: value })}
                        className={`label-caps rounded border px-3 py-1.5 transition-all duration-200 ${
                          form.status === value
                            ? "border-muted bg-ink/5 text-ink"
                            : "border-hairline text-muted hover:border-muted hover:text-ink"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </Field>
              </div>

              {error && (
                <p
                  role="alert"
                  className="flex items-start gap-2 border-t border-danger/20 bg-danger/5 px-6 py-3.5 font-body text-body-md text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>{error}</span>
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-hairline bg-paper-dim px-6 py-4">
                <button
                  type="button"
                  onClick={() => !busy && onClose?.()}
                  disabled={busy}
                  className="label-caps rounded border border-hairline px-5 py-2.5 text-muted transition-colors duration-200 hover:border-muted hover:text-ink disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded bg-ink px-5 py-2.5 label-caps text-paper transition-all duration-200 hover:bg-ink-soft disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
                  {busy ? "Saving" : "Save"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function Field({ label, htmlFor, hint, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label-caps mb-1 flex items-baseline gap-2 text-muted">
        {label}
        {hint && <span className="text-muted-light">{hint}</span>}
      </label>
      {children}
    </div>
  );
}
