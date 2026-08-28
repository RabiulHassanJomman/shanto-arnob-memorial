import { createClient } from "@supabase/supabase-js";
import {
  isMissingColumn,
  normaliseMemory,
  normaliseProfile,
  normaliseSettings,
} from "@/lib/supabaseClient";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * A client for server rendering only.
 *
 * Separate from the browser client because that one persists its session to
 * localStorage for the admin area — which does not exist on the server. This
 * one holds no session at all; it only ever reads public, approved content.
 */
const supabaseServer =
  SUPABASE_URL && SUPABASE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

/**
 * Approved memories in the caretaker's chosen order.
 *
 * `sort_order` is added by add-sort-order.sql. Until that has run the column
 * does not exist and ordering by it fails outright, so fall back to
 * newest-first: a pending migration must never leave the gallery empty.
 */
async function fetchApprovedMemories() {
  const base = () =>
    supabaseServer.from("memories").select("*").eq("status", "approved").limit(60);

  const ordered = await base()
    .order("sort_order", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (isMissingColumn(ordered.error)) {
    return base().order("created_at", { ascending: false });
  }
  return ordered;
}

/**
 * Everything the memorial page needs, fetched before the page is sent.
 *
 * This is what removes the flash of placeholder content: the HTML that reaches
 * the browser already contains their real names and photographs, so there is
 * no first paint showing something else.
 */
export async function loadMemorial() {
  if (!supabaseServer) {
    return { settings: null, profiles: [], memories: [] };
  }

  const [settingsResult, profilesResult, memoriesResult] = await Promise.all([
    supabaseServer.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    supabaseServer.from("site_profiles").select("*").order("position", { ascending: true }),
    fetchApprovedMemories(),
  ]);

  for (const [label, result] of [
    ["site_settings", settingsResult],
    ["site_profiles", profilesResult],
    ["memories", memoriesResult],
  ]) {
    if (result.error) console.error(`[server] ${label}:`, result.error.message);
  }

  return {
    settings: settingsResult.data ? normaliseSettings(settingsResult.data) : null,
    profiles: (profilesResult.data ?? []).map(normaliseProfile),
    memories: (memoriesResult.data ?? []).map(normaliseMemory),
  };
}
