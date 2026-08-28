/**
 * Turn an Apple HEIC/HEIF photo into a JPEG the web can actually show.
 *
 * iPhones shoot HEIC by default, but only Safari can decode it — in Chrome,
 * Firefox and Edge an <img> pointing at a .heic renders nothing at all. A photo
 * uploaded straight from someone's phone would be invisible to most of the
 * people this page is for.
 *
 * Uses `heic-to`, which wraps a current libheif build. An earlier attempt used
 * `heic2any`; that package has not been updated since 2021, and its bundled
 * decoder rejected photos from recent iPhones with an empty error object —
 * giving no clue as to why. The `/next` entry point exists specifically so the
 * worker and wasm resolve correctly under this bundler.
 *
 * The decoder is only imported when a file actually looks like a HEIC, so
 * anyone uploading an ordinary JPEG never downloads it.
 */

const HEIC_EXTENSIONS = /\.(heic|heif)$/i;

/**
 * A cheap synchronous guess, used only to decide whether loading the decoder is
 * worth it. The authoritative check happens inside `toDisplayableImage`, which
 * reads the file's actual bytes — phones and browsers disagree about the MIME
 * type, and some report nothing at all.
 */
export function isHeic(file) {
  if (!file) return false;
  const type = (file.type || "").toLowerCase();
  return (
    type.startsWith("image/heic") ||
    type.startsWith("image/heif") ||
    ((type === "" || type === "application/octet-stream") && HEIC_EXTENSIONS.test(file.name))
  );
}

/**
 * @param {File} file
 * @returns {Promise<File>} a JPEG, or the original file if it was not HEIC
 * @throws if the file is HEIC but cannot be decoded
 */
export async function toDisplayableImage(file) {
  if (!isHeic(file)) return file;

  let lib;
  try {
    lib = await import("heic-to/next");
  } catch (loadError) {
    console.error("[heic] failed to load the converter:", loadError);
    throw new Error("Could not load the photo converter. Check your connection and try again.");
  }

  // Byte-level confirmation. If the extension lied, hand the file back
  // untouched rather than failing an upload that would have worked.
  try {
    if (!(await lib.isHeic(file))) return file;
  } catch {
    /* fall through and attempt the conversion anyway */
  }

  let jpegBlob;
  try {
    jpegBlob = await lib.heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
  } catch (conversionError) {
    console.error("[heic] conversion failed:", conversionError);
    const raw =
      conversionError?.message ||
      (typeof conversionError === "string" ? conversionError : "") ||
      "";
    const detail = raw.trim() ? ` (${raw.trim()})` : "";
    throw new Error(
      `That photo could not be converted from HEIC${detail}. On an iPhone, ` +
        "Settings → Camera → Formats → Most Compatible saves new photos as JPEG."
    );
  }

  if (!jpegBlob || !jpegBlob.size) {
    throw new Error("The converted photo came back empty. Please try a different file.");
  }

  const name = file.name.replace(HEIC_EXTENSIONS, "") + ".jpg";
  return new File([jpegBlob], name, { type: "image/jpeg", lastModified: file.lastModified });
}
