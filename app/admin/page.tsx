import { Suspense } from "react";
import Link from "next/link";
import { getAdminState } from "@/lib/supabase/server";
import { getAdminData } from "@/lib/content/admin";
import { siteUrl } from "@/lib/site";
import { LoginForm } from "@/components/admin/LoginForm";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { SignOutButton } from "@/components/admin/SignOutButton";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-10 text-center text-charcoal/60">Loading…</p>}>
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  const state = await getAdminState();

  if (state.status === "unconfigured") {
    return (
      <Shell>
        <div className="mx-auto max-w-xl rounded-3xl bg-snow p-8 shadow-soft">
          <h1 className="font-display text-3xl">Connect Supabase first</h1>
          <p className="mt-4 text-charcoal/70">
            The admin panel saves your content in Supabase. Add these to <code>.env.local</code> (and to Vercel → Settings → Environment
            Variables), then restart the dev server:
          </p>
          <pre className="mt-4 overflow-x-auto rounded-xl bg-night p-4 text-sm text-stone">
{`NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SECRET_KEY=...
ADMIN_EMAILS=you@example.com`}
          </pre>
          <p className="mt-4 text-sm text-charcoal/60">Step-by-step setup is in README.md. Until then, the site shows demo content.</p>
        </div>
      </Shell>
    );
  }

  if (state.status === "signed-out") {
    return (
      <Shell>
        <LoginForm />
      </Shell>
    );
  }

  if (state.status === "forbidden") {
    return (
      <Shell>
        <div className="mx-auto max-w-md rounded-3xl bg-snow p-8 text-center shadow-soft">
          <h1 className="font-display text-2xl">No access</h1>
          <p className="mt-3 text-charcoal/70">
            {state.email} is not in <code>ADMIN_EMAILS</code>.
          </p>
          <div className="mt-6">
            <SignOutButton />
          </div>
        </div>
      </Shell>
    );
  }

  const data = await getAdminData();
  return (
    <Shell email={state.email}>
      <AdminDashboard data={data} icalExportUrl={`${siteUrl}/api/ical`} />
    </Shell>
  );
}

function Shell({ children, email }: { children: React.ReactNode; email?: string }) {
  return (
    <div className="min-h-screen">
      <header className="bg-night text-snow">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mascot/medo-small.webp" alt="" className="h-9 w-auto" />
            <span className="font-display text-lg">Admin · Apartman Bjelašnica</span>
          </Link>
          {email && (
            <div className="flex items-center gap-4 text-sm text-stone/70">
              <span className="hidden sm:inline">{email}</span>
              <SignOutButton />
            </div>
          )}
        </div>
        <div className="led-line opacity-60" />
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10">{children}</main>
    </div>
  );
}
