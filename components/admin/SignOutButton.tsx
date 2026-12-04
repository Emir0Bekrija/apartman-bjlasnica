"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { signOut } from "@/app/admin/actions";
import { getBrowserClient } from "@/lib/supabase/browser";

export function SignOutButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await signOut();
          await getBrowserClient().auth.signOut();
          router.refresh();
        })
      }
      className="rounded-full border border-current/30 px-4 py-1.5 text-sm hover:text-led"
    >
      Sign out
    </button>
  );
}
