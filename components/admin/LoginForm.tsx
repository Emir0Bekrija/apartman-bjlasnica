"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getBrowserClient } from "@/lib/supabase/browser";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const { error } = await getBrowserClient().auth.signInWithPassword({
      email: String(fd.get("email")),
      password: String(fd.get("password")),
    });
    setLoading(false);
    if (error) setError(error.message);
    else router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-10 max-w-sm rounded-3xl bg-snow p-8 shadow-soft">
      <h1 className="font-display text-3xl">Sign in</h1>
      <p className="mt-2 text-sm text-charcoal/60">Use the admin account you created in Supabase → Authentication → Users.</p>
      <label className="mt-6 block text-sm font-medium">
        Email
        <input name="email" type="email" required autoComplete="email" className="mt-1 w-full rounded-xl border border-charcoal/15 bg-white px-4 py-3 outline-none focus:border-ochre" />
      </label>
      <label className="mt-4 block text-sm font-medium">
        Password
        <input name="password" type="password" required autoComplete="current-password" className="mt-1 w-full rounded-xl border border-charcoal/15 bg-white px-4 py-3 outline-none focus:border-ochre" />
      </label>
      {error && <p className="mt-4 text-sm text-cilim">{error}</p>}
      <button disabled={loading} className="mt-6 w-full rounded-full bg-charcoal py-3 font-semibold text-snow transition hover:bg-night disabled:opacity-50">
        {loading ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
