import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "./env";

/** Cookie-based client for the logged-in admin (Server Components & Server Actions). */
export async function getAuthClient() {
  if (!isSupabaseConfigured) return null;
  const cookieStore = await cookies();
  // Supabase reads Date.now() to check session expiry. With partial prefetching,
  // cookies() can resolve during a prerender, so keep the rest out of it.
  await io();
  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export type AdminState =
  | { status: "unconfigured" }
  | { status: "signed-out" }
  | { status: "forbidden"; email: string }
  | { status: "ok"; email: string };

export async function getAdminState(): Promise<AdminState> {
  const client = await getAuthClient();
  if (!client) return { status: "unconfigured" };
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return { status: "signed-out" };
  const email = (data.user.email ?? "").toLowerCase();
  const allowed = adminEmails();
  // Only emails listed in ADMIN_EMAILS may edit; an empty list locks everyone out.
  if (!allowed.includes(email)) return { status: "forbidden", email };
  return { status: "ok", email };
}

/** Throws unless the current request belongs to an allowed admin. */
export async function requireAdmin(): Promise<string> {
  const state = await getAdminState();
  if (state.status !== "ok") throw new Error("Not authorized");
  return state.email;
}
