import {
  MEDIA_BUCKET,
  isMissingColumn,
  normaliseMemory,
  normaliseProfile,
  normaliseSettings,
  supabase,
} from "@/lib/supabaseClient";

/* -------------------------------------------------------------------------- */
/*  Authentication                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Sign in with email and password.
 *
 * Being signed in is not the same as being an admin — every write policy also
 * calls is_admin(), which checks the allowlist table. A stray account that
 * somehow gets created can log in here and still change nothing.
 */
export async function signIn(email, password) {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) throw new Error(friendlyAuthError(error.message));
  return data.user;
}

export async function signOut() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session ?? null;
}

/** Subscribe to sign-in / sign-out. Returns an unsubscribe function. */
export function onAuthChange(callback) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session ?? null);
  });
  return () => data.subscription.unsubscribe();
}

/**
 * Is the signed-in user on the admin allowlist?
 *
 * The row-level security policy on `admins` only exposes a user's own row, so
 * this returns true exactly when the current user is genuinely an admin.
 */
export async function isCurrentUserAdmin() {
  if (!supabase) return false;

  const { data: userData } = await supabase.auth.getUser();
  const userId = userData?.user?.id;
  if (!userId) return false;

  const { data, error } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("[admin] allowlist check failed:", error.message);
    return false;
  }
  return Boolean(data);
}

function friendlyAuthError(message) {
  if (/invalid login credentials/i.test(message)) {
    return "That email and password do not match an account.";
  }
  if (/email not confirmed/i.test(message)) {
    return "This account has not been confirmed yet. Confirm it in Authentication → Users.";
  }
  if (/rate limit|too many/i.test(message)) {
    return "Too many attempts. Wait a minute and try again.";
  }
  return message;
}

/* -------------------------------------------------------------------------- */
/*  Memories                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Every memory regardless of status. Only returns rows when the caller is an
 * admin — otherwise the read policy silently limits this to approved ones.
 */
export async function fetchAllMemories() {
  requireClient();

  const base = () => supabase.from("memories").select("*");

  let { data, error } = await base()
    .order("sort_order", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  // Same fallback as the public page: the admin must stay usable before
  // add-sort-order.sql has been run.
  if (isMissingColumn(error)) {
    ({ data, error } = await base().order("created_at", { ascending: false }));
  }

  if (error) throw new Error(error.message);
  return (data ?? []).map(normaliseMemory);
}

/** Approve, reject, or send a memory back to the queue. */
export async function setMemoryStatus(id, status, note = null) {
  requireClient();

  const { data, error } = await supabase
    .from("memories")
    .update({
      status,
      reviewed_at: new Date().toISOString(),
      review_note: note,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normaliseMemory(data);
}

/** Save edits to a memory's text fields. */
export async function updateMemory(id, fields) {
  requireClient();

  const payload = {};
  if (fields.caption !== undefined) payload.caption = fields.caption?.trim() || null;
  if (fields.uploaderName !== undefined)
    payload.uploader_name = fields.uploaderName?.trim() || null;
  if (fields.category !== undefined) payload.category = fields.category;
  if (fields.location !== undefined) payload.location = fields.location?.trim() || null;
  if (fields.takenAt !== undefined) payload.taken_at = fields.takenAt || null;
  if (fields.status !== undefined) payload.status = fields.status;

  const { data, error } = await supabase
    .from("memories")
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normaliseMemory(data);
}

/**
 * Delete a memory and, when we know where it lives, its file too.
 *
 * The row goes first. If the storage delete then fails the gallery is already
 * correct and only an orphaned file remains — the harmless direction to fail in.
 */
export async function deleteMemory(id, storagePath) {
  requireClient();

  const { error } = await supabase.from("memories").delete().eq("id", id);
  if (error) throw new Error(error.message);

  if (storagePath) {
    const { error: storageError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .remove([storagePath]);
    if (storageError) {
      console.warn("[admin] row deleted but file remains:", storageError.message);
    }
  }
}

/**
 * Write a new running order.
 *
 * Takes the memories in the order they should appear and gives them
 * sort_order 1, 2, 3… Only rows whose position actually changed are written,
 * so nudging one memory up costs two updates rather than rewriting the lot.
 *
 * @param {Array} ordered memories in their intended display order
 * @returns {Promise<Array>} the same list with sortOrder brought up to date
 */
export async function saveMemoryOrder(ordered) {
  requireClient();

  const changed = ordered
    .map((memory, index) => ({ memory, position: index + 1 }))
    .filter(({ memory, position }) => memory.sortOrder !== position);

  if (changed.length === 0) return ordered;

  const results = await Promise.all(
    changed.map(({ memory, position }) =>
      supabase.from("memories").update({ sort_order: position }).eq("id", memory.id)
    )
  );

  const failed = results.find((r) => r.error);
  if (failed) throw new Error(failed.error.message);

  return ordered.map((memory, index) => ({ ...memory, sortOrder: index + 1 }));
}

/** Add a memory straight to the site, bypassing the queue. */
export async function adminCreateMemory(fields) {
  requireClient();

  const { data, error } = await supabase
    .from("memories")
    .insert({
      // Blank is stored as null, so the page has one absence to check, not two.
      uploader_name: fields.uploaderName?.trim() || null,
      caption: fields.caption?.trim() || null,
      category: fields.category,
      media_url: fields.mediaUrl,
      storage_path: fields.storagePath ?? null,
      media_type: fields.mediaType ?? "image",
      location: fields.location?.trim() || null,
      taken_at: fields.takenAt || null,
      status: fields.status ?? "approved",
      sort_order: 0, // lands at the top; reordering renumbers from 1
      reviewed_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normaliseMemory(data);
}

/* -------------------------------------------------------------------------- */
/*  Site content                                                              */
/* -------------------------------------------------------------------------- */

/** Admin view of the tribute cards. */
export async function fetchProfilesForAdmin() {
  requireClient();

  const { data, error } = await supabase
    .from("site_profiles")
    .select("*")
    .order("position", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map(normaliseProfile);
}

/** Create or update one tribute card. */
export async function saveProfile(profile) {
  requireClient();

  const { data, error } = await supabase
    .from("site_profiles")
    .upsert(
      {
        id: profile.id,
        position: profile.position ?? 0,
        name: profile.name.trim(),
        born: profile.born?.trim() || null,
        passed: profile.passed?.trim() || null,
        quote: profile.quote?.trim() || null,
        portrait_url: profile.portrait?.trim() || null,
        hometown: profile.hometown?.trim() || null,
        passion: profile.passion?.trim() || null,
        student_id: profile.studentId?.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normaliseProfile(data);
}

/** Save the page title and subtitle. Always writes the single settings row. */
export async function saveSettings(settings) {
  requireClient();

  const { data, error } = await supabase
    .from("site_settings")
    .upsert(
      {
        id: 1,
        site_name: settings.siteName.trim(),
        title: settings.title.trim(),
        subtitle: settings.subtitle?.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normaliseSettings(data);
}

function requireClient() {
  if (!supabase) throw new Error("Supabase is not configured.");
}
