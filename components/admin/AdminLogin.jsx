"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, ArrowLeft, KeyRound, Loader2 } from "lucide-react";
import { signIn } from "@/lib/adminApi";

/**
 * Sign-in screen for the admin area.
 *
 * The form is a courtesy, not a security boundary — every rule that matters is
 * enforced by row-level security in Postgres. Getting past this screen without
 * a valid session still grants nothing.
 */
export default function AdminLogin({ onSignedIn, notice }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
      onSignedIn?.();
    } catch (signInError) {
      setError(signInError.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-gutter py-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-sm"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-6 flex h-11 w-11 items-center justify-center rounded-full border border-hairline text-muted-deep">
            <KeyRound className="h-4 w-4" aria-hidden />
          </div>
          <p className="label-caps mb-3 text-muted-deep">Eternal Bond</p>
          <h1 className="font-display text-headline-md text-ink">Caretaker sign in</h1>
          <p className="mt-3 font-body text-body-md text-muted">
            For the people looking after this memorial.
          </p>
        </div>

        {notice && (
          <p className="mb-6 rounded border border-hairline bg-ink/[0.03] px-4 py-3 font-body text-body-md text-ink">
            {notice}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-hairline bg-paper-raised p-7 shadow-tribute"
        >
          <div className="mb-6">
            <label htmlFor="email" className="label-caps mb-1 block text-muted">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              disabled={busy}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-underline"
              placeholder="you@example.com"
            />
          </div>

          <div className="mb-7">
            <label htmlFor="password" className="label-caps mb-1 block text-muted">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              disabled={busy}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field-underline"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="mb-5 flex items-start gap-2 rounded border border-danger/20 bg-danger/5 px-3.5 py-2.5 font-body text-body-md text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded bg-ink px-6 py-3
                       label-caps text-paper transition-all duration-200 hover:bg-ink-soft
                       active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                Signing in
              </>
            ) : (
              "Sign in"
            )}
          </button>
        </form>

        <a
          href="/"
          className="mt-6 inline-flex items-center gap-2 font-body text-body-md text-muted transition-colors duration-200 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back to the memorial
        </a>
      </motion.div>
    </div>
  );
}
