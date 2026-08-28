import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

/**
 * Supabase renamed the browser-safe key. Newer projects hand out
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (an `sb_publishable_…` string); older
 * ones use NEXT_PUBLIC_SUPABASE_ANON_KEY (a JWT). Both are public by design
 * and both authenticate the same way, so accept whichever the project gave.
 *
 * Next.js inlines each NEXT_PUBLIC_* reference at build time, so this reads as
 * a plain literal fallback in the bundle.
 */
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Name of the Storage bucket created by schema.sql. */
export const MEDIA_BUCKET = "memorial-media";

/** 50 MB, matching the bucket's file_size_limit. */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/**
 * True when both env vars are present. The whole app degrades gracefully to
 * bundled seed memories when this is false, so the page can be previewed
 * before a Supabase project exists.
 */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        // The admin area needs a session that survives a page refresh, and a
        // token that renews itself so a long moderation sitting does not expire
        // mid-edit. Visitors never sign in, so this costs them nothing.
        persistSession: true,
        autoRefreshToken: true,
        // No magic links or OAuth redirects, so there is never a session in
        // the URL to pick up.
        detectSessionInUrl: false,
      },
    })
  : null;

/* -------------------------------------------------------------------------- */
/*  Reading                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Postgres 42703: the query named a column the table does not have.
 *
 * Used to fall back gracefully when a migration has not been run yet — a
 * pending schema change must never blank the memorial.
 */
export function isMissingColumn(error) {
  return error?.code === "42703";
}

/** Map a database row onto the shape the UI components consume. */
export function normaliseMemory(row) {
  return {
    id: row.id,
    caption: row.caption ?? null,
    category: row.category ?? "Memories",
    uploader: row.uploader_name ?? null,
    url: row.media_url,
    type: row.media_type ?? "image",
    location: row.location ?? null,
    takenAt: row.taken_at ?? null,
    createdAt: row.created_at ?? null,
    status: row.status ?? "approved",
    sortOrder: row.sort_order ?? null,
    storagePath: row.storage_path ?? null,
    reviewedAt: row.reviewed_at ?? null,
    reviewNote: row.review_note ?? null,
  };
}

/* -------------------------------------------------------------------------- */
/*  Writing                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Upload a File to Storage using XMLHttpRequest so we can report real byte
 * progress. supabase-js's storage client has no progress callback, but it
 * speaks the same REST endpoint, so this stays fully compatible.
 *
 * @param {File}     file
 * @param {string}   objectPath   path inside the bucket, e.g. "2026/uuid.jpg"
 * @param {Function} onProgress   receives 0–100
 * @returns {Promise<{path: string, publicUrl: string}>}
 */
export async function uploadMediaWithProgress(file, objectPath, onProgress) {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured.");

  // Upload as the signed-in admin when there is a session. Only admins may
  // write to the bucket now, so the anon key alone would be rejected — the
  // request has to carry the caller's own access token.
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData?.session?.access_token ?? SUPABASE_ANON_KEY;

  return new Promise((resolve, reject) => {
    const endpoint = `${SUPABASE_URL}/storage/v1/object/${MEDIA_BUCKET}/${objectPath}`;
    const xhr = new XMLHttpRequest();

    xhr.open("POST", endpoint, true);
    xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
    xhr.setRequestHeader("authorization", `Bearer ${accessToken}`);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "3600");
    if (file.type) xhr.setRequestHeader("content-type", file.type);

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || typeof onProgress !== "function") return;
      // Cap at 99 — the last percent belongs to the server's response.
      onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (typeof onProgress === "function") onProgress(100);
        resolve({
          path: objectPath,
          publicUrl: getPublicUrl(objectPath),
        });
      } else {
        reject(new Error(parseStorageError(xhr)));
      }
    };

    xhr.onerror = () =>
      reject(new Error("Network error while uploading. Please check your connection."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));

    xhr.send(file);
  });
}

/** Public URL for an object in the memorial-media bucket. Module-private. */
function getPublicUrl(objectPath) {
  if (supabase) {
    const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(objectPath);
    if (data?.publicUrl) return data.publicUrl;
  }
  return `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${objectPath}`;
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Build a collision-proof, URL-safe object path for an upload.
 *
 * @param {File}   file
 * @param {object} [options]
 * @param {string} [options.prefix] folder inside the bucket; defaults to the
 *                                  current year, so memories file themselves
 *                                  chronologically. Portraits pass "portraits".
 */
export function buildObjectPath(file, { prefix } = {}) {
  const extension = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const slug =
    (file.name.replace(/\.[^.]+$/, "") || "memory")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "memory";
  const unique =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const folder = prefix || String(new Date().getFullYear());
  return `${folder}/${slug}-${unique}.${extension}`;
}

/** "image" | "video", derived from the browser-reported MIME type. */
export function detectMediaType(file) {
  return file?.type?.startsWith("video/") ? "video" : "image";
}

/** Turn a failed storage response into something worth reading. */
function parseStorageError(xhr) {
  try {
    const body = JSON.parse(xhr.responseText);
    if (body?.message) return body.message;
    if (body?.error) return body.error;
  } catch {
    /* response was not JSON */
  }
  if (xhr.status === 404) {
    return `Bucket "${MEDIA_BUCKET}" was not found. Run schema.sql in your Supabase project.`;
  }
  if (xhr.status === 403 || xhr.status === 401) {
    return "Upload was rejected. Sign in as an admin — only admins may upload now.";
  }
  if (xhr.status === 413) {
    return "That file is larger than the 50 MB limit.";
  }
  return `Upload failed (HTTP ${xhr.status}).`;
}

/* -------------------------------------------------------------------------- */
/*  Site content                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Load the editable page content — the two tribute cards and the page title.
 * Returns null for anything the database has not been given yet, so callers
 * fall back to the defaults bundled in data/memorial.js.
 *
 * @returns {Promise<{settings: object|null, profiles: Array}>}
 */
export async function fetchSiteContent() {
  if (!supabase) return { settings: null, profiles: [] };

  const [settingsResult, profilesResult] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("site_profiles").select("*").order("position", { ascending: true }),
  ]);

  if (settingsResult.error) {
    console.error("[supabase] site_settings:", settingsResult.error.message);
  }
  if (profilesResult.error) {
    console.error("[supabase] site_profiles:", profilesResult.error.message);
  }

  return {
    settings: settingsResult.data ? normaliseSettings(settingsResult.data) : null,
    profiles: (profilesResult.data ?? []).map(normaliseProfile),
  };
}

export function normaliseSettings(row) {
  return {
    siteName: row.site_name,
    title: row.title,
    subtitle: row.subtitle ?? "",
  };
}

export function normaliseProfile(row) {
  return {
    id: row.id,
    position: row.position ?? 0,
    name: row.name,
    born: row.born ?? "",
    passed: row.passed ?? "",
    quote: row.quote ?? "",
    portrait: row.portrait_url ?? "",
    hometown: row.hometown ?? "",
    passion: row.passion ?? "",
    studentId: row.student_id ?? "",
  };
}
