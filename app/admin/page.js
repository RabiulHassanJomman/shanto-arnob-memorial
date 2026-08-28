"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Images, LogOut, Plus, RefreshCw, Settings2, ShieldAlert } from "lucide-react";
import AdminLogin from "@/components/admin/AdminLogin";
import MemoryTable from "@/components/admin/MemoryTable";
import MemoryEditor from "@/components/admin/MemoryEditor";
import SiteEditor from "@/components/admin/SiteEditor";
import Toast from "@/components/Toast";
import {
  adminCreateMemory,
  deleteMemory,
  fetchAllMemories,
  getSession,
  isCurrentUserAdmin,
  onAuthChange,
  saveMemoryOrder,
  setMemoryStatus,
  signOut,
  updateMemory,
} from "@/lib/adminApi";
import { fetchSiteContent, isSupabaseConfigured } from "@/lib/supabaseClient";

/*
 * There is no review queue any more. It existed while visitors could
 * contribute; since public writes were revoked nothing can arrive needing
 * review, so the tab sat permanently empty. `status` is still used — the
 * archive can hide a memory without deleting it.
 */
const TABS = [
  { id: "all", label: "All memories", icon: Images },
  { id: "site", label: "Page content", icon: Settings2 },
];

export default function AdminPage() {
  const [phase, setPhase] = useState("checking"); // checking | anon | denied | ready
  const [tab, setTab] = useState("all");
  const [memories, setMemories] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [editing, setEditing] = useState({ open: false, memory: null });
  const orderBeforeDrag = useRef(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((title, variant = "success") => {
    setToast({ title, variant });
  }, []);

  /* ----------------------------- session ----------------------------- */

  const resolveAccess = useCallback(async () => {
    const session = await getSession();
    if (!session) {
      setPhase("anon");
      return false;
    }
    const allowed = await isCurrentUserAdmin();
    setPhase(allowed ? "ready" : "denied");
    return allowed;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setPhase("anon");
      return undefined;
    }
    resolveAccess();
    return onAuthChange(() => resolveAccess());
  }, [resolveAccess]);

  /* ------------------------------ data ------------------------------- */

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, content] = await Promise.all([fetchAllMemories(), fetchSiteContent()]);
      setMemories(rows);
      setSettings(content.settings);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (phase === "ready") load();
  }, [phase, load]);

  /* ----------------------------- actions ----------------------------- */

  async function withBusy(id, work, successMessage) {
    setBusyId(id);
    try {
      await work();
      if (successMessage) notify(successMessage);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  const handleApprove = (memory) =>
    withBusy(
      memory.id,
      async () => {
        const updated = await setMemoryStatus(memory.id, "approved");
        setMemories((rows) => rows.map((r) => (r.id === updated.id ? updated : r)));
      },
      "Approved — it is on the site now."
    );

  const handleReject = (memory) =>
    withBusy(
      memory.id,
      async () => {
        const updated = await setMemoryStatus(memory.id, "rejected");
        setMemories((rows) => rows.map((r) => (r.id === updated.id ? updated : r)));
      },
      "Hidden from the site."
    );

  const handleDelete = (memory) => {
    const ok = window.confirm(
      `Delete "${memory.caption || "this memory"}" permanently?\n\nThe photo or video will be removed from storage too. This cannot be undone.`
    );
    if (!ok) return;

    return withBusy(
      memory.id,
      async () => {
        await deleteMemory(memory.id, memory.storagePath);
        setMemories((rows) => rows.filter((r) => r.id !== memory.id));
      },
      "Deleted."
    );
  };

  /**
   * Move a memory earlier or later in the gallery.
   *
   * The list is reordered on screen first and written afterwards. If the write
   * fails the old order is put back, so the screen never ends up claiming an
   * arrangement the database does not have.
   */
  async function handleMove(from, to) {
    if (to < 0 || to >= memories.length) return;

    const previous = memories;
    const next = [...memories];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setMemories(next);

    try {
      const saved = await saveMemoryOrder(next);
      setMemories(saved);
    } catch (error) {
      setMemories(previous);
      notify(error.message, "error");
    }
  }

  /**
   * Live reordering while a row is being dragged.
   *
   * Only moves pixels — nothing is written until the drag ends. Saving on
   * every frame would fire a request for every row crossed.
   */
  function handleReorder(next) {
    if (!orderBeforeDrag.current) orderBeforeDrag.current = memories;
    setMemories(next);
  }

  /** Persist whatever order the drag finished in. */
  async function handleCommitOrder() {
    const previous = orderBeforeDrag.current;
    orderBeforeDrag.current = null;
    if (!previous) return;

    try {
      const saved = await saveMemoryOrder(memories);
      setMemories(saved);
    } catch (error) {
      setMemories(previous);
      notify(error.message, "error");
    }
  }

  async function handleSaveMemory(form, isNew) {
    if (isNew) {
      const created = await adminCreateMemory(form);
      setMemories((rows) => [created, ...rows]);
      notify("Memory added.");
    } else {
      const updated = await updateMemory(editing.memory.id, form);
      setMemories((rows) => rows.map((r) => (r.id === updated.id ? updated : r)));
      notify("Changes saved.");
    }
    setEditing({ open: false, memory: null });
  }

  /* ------------------------------ render ----------------------------- */

  if (phase === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <p className="font-body text-body-md text-muted">Checking your session…</p>
      </div>
    );
  }

  if (phase === "anon") {
    return (
      <AdminLogin
        onSignedIn={resolveAccess}
        notice={
          isSupabaseConfigured
            ? null
            : "Supabase is not connected yet, so signing in will not work."
        }
      />
    );
  }

  if (phase === "denied") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-gutter">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-6 flex h-11 w-11 items-center justify-center rounded-full border border-danger/40 text-danger">
            <ShieldAlert className="h-4 w-4" aria-hidden />
          </div>
          <h1 className="font-display text-headline-md text-ink">Not a caretaker</h1>
          <p className="mt-3 font-body text-body-md text-muted">
            You are signed in, but this account is not on the admin list. Add it by running the
            bootstrap block at the bottom of <code>schema-admin.sql</code>.
          </p>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              setPhase("anon");
            }}
            className="mt-8 label-caps rounded border border-hairline px-5 py-2.5 text-muted transition-colors duration-200 hover:border-muted hover:text-ink"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper">
      {/* Header */}
      <header className="border-b border-hairline bg-paper-raised">
        <div className="shell flex h-20 items-center justify-between gap-6">
          <div>
            <p className="label-caps text-muted-deep">Caretaker</p>
            <h1 className="font-display text-headline-sm text-ink">Eternal Bond</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded border border-hairline px-4 py-2.5 label-caps text-muted transition-colors duration-200 hover:border-muted hover:text-ink disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <a
              href="/"
              className="hidden rounded border border-hairline px-4 py-2.5 label-caps text-muted transition-colors duration-200 hover:border-muted hover:text-ink sm:inline-block"
            >
              View site
            </a>

            <button
              type="button"
              onClick={async () => {
                await signOut();
                setPhase("anon");
              }}
              className="inline-flex items-center gap-2 rounded bg-ink px-4 py-2.5 label-caps text-paper transition-all duration-200 hover:bg-ink-soft"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-hairline">
        <nav className="shell flex gap-1 overflow-x-auto">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`relative flex shrink-0 items-center gap-2 px-4 py-4 label-caps transition-colors duration-200 ${
                  active ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {label}
                {active && (
                  <motion.span
                    layoutId="admin-tab"
                    className="absolute inset-x-2 bottom-0 h-0.5 bg-muted-light"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Body */}
      <main className="shell py-10">
        {tab === "all" && (
          <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <SectionHead
                title="Everything shared"
                subtitle={`${memories.length} ${memories.length === 1 ? "memory" : "memories"} in total. The arrows set the order they appear in on the site.`}
                flush
              />
              <button
                type="button"
                onClick={() => setEditing({ open: true, memory: null })}
                className="inline-flex items-center gap-2 rounded bg-ink px-5 py-2.5 label-caps text-paper transition-all duration-200 hover:bg-ink-soft"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden />
                Add a memory
              </button>
            </div>
            <MemoryTable
              memories={memories}
              busyId={busyId}
              onApprove={handleApprove}
              onReject={handleReject}
              onEdit={(memory) => setEditing({ open: true, memory })}
              onDelete={handleDelete}
              onMove={handleMove}
              onReorder={handleReorder}
              onCommitOrder={handleCommitOrder}
              emptyMessage="No memories yet."
            />
          </>
        )}

        {tab === "site" && (
          <>
            <SectionHead
              title="Page content"
              subtitle="The headline and the two tribute cards, as they appear on the memorial."
            />
            <SiteEditor
              settings={settings}
              onSaved={(message) => notify(message)}
              onError={(message) => notify(message, "error")}
            />
          </>
        )}
      </main>

      <MemoryEditor
        open={editing.open}
        memory={editing.memory}
        onClose={() => setEditing({ open: false, memory: null })}
        onSave={handleSaveMemory}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

function SectionHead({ title, subtitle, flush = false }) {
  return (
    <div className={flush ? "" : "mb-6"}>
      <h2 className="font-display text-headline-md text-ink">{title}</h2>
      <p className="mt-2 max-w-2xl font-body text-body-md text-muted">{subtitle}</p>
    </div>
  );
}
