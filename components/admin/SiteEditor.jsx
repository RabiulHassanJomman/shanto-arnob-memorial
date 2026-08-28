"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Save } from "lucide-react";
import { fetchProfilesForAdmin, saveProfile, saveSettings } from "@/lib/adminApi";
import PortraitField from "@/components/admin/PortraitField";
import { memorial as defaultMemorial, profiles as defaultProfiles } from "@/data/memorial";

/**
 * Editor for everything that is not a memory: the headline, the subtitle, and
 * the two tribute cards.
 *
 * One Save button covers the whole tab. Per-card saving was the earlier design
 * and it misled — editing one card and pressing its neighbour's button looked
 * identical to saving, so half the page silently stayed on placeholder text.
 */
export default function SiteEditor({ settings, onSaved, onError }) {
  const [pageForm, setPageForm] = useState({
    siteName: settings?.siteName ?? defaultMemorial.siteName,
    title: settings?.title ?? defaultMemorial.title,
    subtitle: settings?.subtitle ?? defaultMemorial.subtitle,
  });
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await fetchProfilesForAdmin();
        if (cancelled) return;
        setCards(mergeCards(rows, defaultProfiles.map(toCard)));
      } catch (error) {
        if (!cancelled) onError?.(error.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onError]);

  // Losing edits to a closed tab is the exact failure this tab already caused
  // once, so warn before it can happen again.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const updatePage = useCallback((patch) => {
    setPageForm((current) => ({ ...current, ...patch }));
    setDirty(true);
  }, []);

  const updateCard = useCallback((index, patch) => {
    setCards((current) => current.map((c, i) => (i === index ? { ...c, ...patch } : c)));
    setDirty(true);
  }, []);

  /**
   * Save the page text and every card. Each write is attempted even if an
   * earlier one fails, so one bad field cannot silently drop the rest.
   */
  async function handleSaveAll(event) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    const failures = [];
    const savedIds = new Set();

    try {
      await saveSettings(pageForm);
    } catch (error) {
      failures.push(`page text — ${error.message}`);
    }

    for (const card of cards) {
      if (!card.name?.trim()) {
        failures.push(`a card is missing a name`);
        continue;
      }
      try {
        await saveProfile(card);
        savedIds.add(card.id);
      } catch (error) {
        failures.push(`${card.name} — ${error.message}`);
      }
    }

    setCards((current) =>
      current.map((c) => (savedIds.has(c.id) ? { ...c, saved: true } : c))
    );
    setSaving(false);

    if (failures.length === 0) {
      setDirty(false);
      onSaved?.("Everything saved.");
    } else {
      onError?.(`Could not save ${failures.join("; ")}`);
    }
  }

  if (loading) {
    return (
      <p className="flex items-center gap-2 font-body text-body-md text-muted">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        Loading page content…
      </p>
    );
  }

  return (
    <form onSubmit={handleSaveAll}>
      <div className="grid gap-8 pb-28">
        {/* ---- Page text ---- */}
        <section className="rounded-lg border border-hairline bg-paper-raised p-6 shadow-tribute">
          <h3 className="mb-5 font-display text-headline-sm text-ink">Page text</h3>

          <div className="grid gap-5">
            <Field label="Site name" htmlFor="se-sitename">
              <input
                id="se-sitename"
                type="text"
                value={pageForm.siteName}
                onChange={(e) => updatePage({ siteName: e.target.value })}
                className="field-underline"
              />
            </Field>

            <Field label="Headline" htmlFor="se-title">
              <input
                id="se-title"
                type="text"
                value={pageForm.title}
                onChange={(e) => updatePage({ title: e.target.value })}
                className="field-underline"
              />
            </Field>

            <Field label="Subtitle" htmlFor="se-subtitle">
              <textarea
                id="se-subtitle"
                rows={2}
                value={pageForm.subtitle}
                onChange={(e) => updatePage({ subtitle: e.target.value })}
                className="field-underline resize-none"
              />
            </Field>
          </div>
        </section>

        {/* ---- Tribute cards ---- */}
        <div className="grid gap-6 lg:grid-cols-2">
          {cards.map((card, index) => (
            <section
              key={card.id}
              className="rounded-lg border border-hairline bg-paper-raised p-6 shadow-tribute"
            >
              <div className="mb-5 flex items-baseline justify-between gap-3">
                <h3 className="font-display text-headline-sm text-ink">
                  {card.name || "Untitled card"}
                </h3>
                <span className="flex shrink-0 items-center gap-2">
                  {!card.saved && (
                    <span className="label-caps rounded-sm border border-amber/40 bg-amber/10 px-2 py-0.5 text-amber-deep">
                      Placeholder
                    </span>
                  )}
                  <span className="label-caps text-muted-light">
                    {index === 0 ? "Left" : "Right"}
                  </span>
                </span>
              </div>

              <div className="grid gap-5">
                <Field label="Name" htmlFor={`name-${card.id}`}>
                  <input
                    id={`name-${card.id}`}
                    type="text"
                    value={card.name}
                    onChange={(e) => updateCard(index, { name: e.target.value })}
                    className="field-underline"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Born" htmlFor={`born-${card.id}`}>
                    <input
                      id={`born-${card.id}`}
                      type="text"
                      value={card.born}
                      onChange={(e) => updateCard(index, { born: e.target.value })}
                      className="field-underline"
                    />
                  </Field>
                  <Field label="Passed" htmlFor={`passed-${card.id}`}>
                    <input
                      id={`passed-${card.id}`}
                      type="text"
                      value={card.passed}
                      onChange={(e) => updateCard(index, { passed: e.target.value })}
                      className="field-underline"
                    />
                  </Field>
                </div>

                <Field label="Quote" htmlFor={`quote-${card.id}`}>
                  <textarea
                    id={`quote-${card.id}`}
                    rows={2}
                    value={card.quote}
                    onChange={(e) => updateCard(index, { quote: e.target.value })}
                    className="field-underline resize-none"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Hometown" htmlFor={`town-${card.id}`}>
                    <input
                      id={`town-${card.id}`}
                      type="text"
                      value={card.hometown}
                      onChange={(e) => updateCard(index, { hometown: e.target.value })}
                      className="field-underline"
                    />
                  </Field>
                  <Field label="Passion" htmlFor={`passion-${card.id}`}>
                    <input
                      id={`passion-${card.id}`}
                      type="text"
                      value={card.passion}
                      onChange={(e) => updateCard(index, { passion: e.target.value })}
                      className="field-underline"
                    />
                  </Field>
                </div>

                <Field label="Student ID" htmlFor={`sid-${card.id}`}>
                  <input
                    id={`sid-${card.id}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={20}
                    value={card.studentId ?? ""}
                    onChange={(e) => updateCard(index, { studentId: e.target.value })}
                    className="field-underline tabular-nums"
                  />
                </Field>

                <PortraitField
                  cardId={card.id}
                  value={card.portrait}
                  disabled={saving}
                  onChange={(url) => updateCard(index, { portrait: url })}
                />
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* ---- One save bar for the whole tab ---- */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-paper/90 backdrop-blur-md">
        <div className="shell flex items-center justify-between gap-4 py-4">
          <p className="font-body text-body-md text-muted">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={dirty ? "dirty" : "clean"}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="inline-flex items-center gap-2"
              >
                {dirty ? (
                  "Unsaved changes"
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5 text-muted-deep" aria-hidden />
                    All changes saved
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </p>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex shrink-0 items-center gap-2 rounded bg-ink px-6 py-3 label-caps
                       text-paper transition-all duration-200 hover:bg-ink-soft active:scale-[0.99]
                       disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden />
            )}
            {saving ? "Saving" : "Save everything"}
          </button>
        </div>
      </div>
    </form>
  );
}

/**
 * Show every card, whether or not it has been saved.
 *
 * Listing only what the database returned made an unsaved card vanish from
 * this form — leaving no way to ever create it. Merge by id so both always
 * appear, and flag the ones still on their bundled placeholders.
 */
function mergeCards(rows, defaults) {
  const merged = defaults.map((card, i) => ({
    ...card,
    position: card.position ?? i,
    saved: false,
  }));

  for (const row of rows) {
    const card = { ...row, position: row.position ?? 0, saved: true };
    const index = merged.findIndex((c) => c.id === row.id);
    if (index >= 0) merged[index] = card;
    else merged.push(card);
  }

  return merged.sort((a, b) => a.position - b.position);
}

function toCard(profile) {
  return {
    id: profile.id,
    position: profile.id === "shanto" ? 0 : 1,
    name: profile.name,
    born: profile.born,
    passed: profile.passed,
    quote: profile.quote,
    portrait: profile.portrait,
    hometown: profile.details?.[0]?.label ?? "",
    passion: profile.details?.[1]?.label ?? "",
    studentId: profile.studentId ?? "",
  };
}

function Field({ label, htmlFor, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label-caps mb-1 block text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}
