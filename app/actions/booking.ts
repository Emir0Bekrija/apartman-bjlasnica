"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { getServiceClient } from "@/lib/supabase/admin";
import { getAvailability, overlapsBusy } from "@/lib/availability";
import { getContent } from "@/lib/content";
import { LEGAL_VERSION } from "@/lib/legal";

export type BookingResult = { ok: true } | { ok: false; error: "invalid" | "overlap" | "unavailable" | "rate" };

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const requestSchema = z
  .object({
    checkIn: isoDate,
    checkOut: isoDate,
    guests: z.coerce.number().int().min(1).max(20),
    name: z.string().trim().min(2).max(100),
    email: z.email().max(200),
    phone: z.string().trim().max(40).optional().default(""),
    message: z.string().trim().max(2000).optional().default(""),
    locale: z.string().max(5).optional().default("en"),
    website: z.string().max(0).optional(), // honeypot: must stay empty
    // the guest must accept both legal texts; the form can't be sent without them
    acceptPrivacy: z.literal(true),
    acceptTerms: z.literal(true),
  })
  .refine((v) => v.checkOut > v.checkIn, { path: ["checkOut"] });

// Best-effort, per-instance rate limit (5 requests / 10 min per IP).
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

async function notifyOwner(data: z.infer<typeof requestSchema>) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.OWNER_EMAIL;
  if (!key || !to) return;
  const from = process.env.RESEND_FROM || "Apartment Bjelašnica <onboarding@resend.dev>";
  const lines = [
    `New booking request`,
    ``,
    `Dates: ${data.checkIn} → ${data.checkOut}`,
    `Guests: ${data.guests}`,
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone || "-"}`,
    `Language: ${data.locale}`,
    `Accepted privacy policy & terms: yes (version ${LEGAL_VERSION})`,
    ``,
    data.message || "(no message)",
    ``,
    `Confirm or decline it in /admin.`,
  ];
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: data.email, subject: `Booking request: ${data.checkIn} → ${data.checkOut}`, text: lines.join("\n") }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    console.error("[booking] email failed:", (err as Error).message);
  }
}

export async function submitBookingRequest(input: unknown): Promise<BookingResult> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const data = parsed.data;

  const today = new Date().toISOString().slice(0, 10);
  if (data.checkIn < today) return { ok: false, error: "invalid" };

  const { settings } = await getContent();
  if (data.guests > settings.maxGuests) return { ok: false, error: "invalid" };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) return { ok: false, error: "rate" };

  const { ranges } = await getAvailability();
  if (overlapsBusy(ranges, data.checkIn, data.checkOut)) return { ok: false, error: "overlap" };

  const client = getServiceClient();
  if (!client) {
    console.warn("[booking] Supabase is not configured; request not stored:", data);
    return { ok: false, error: "unavailable" };
  }

  const { error } = await client.from("booking_requests").insert({
    check_in: data.checkIn,
    check_out: data.checkOut,
    guests: data.guests,
    name: data.name,
    email: data.email,
    phone: data.phone,
    message: data.message,
    locale: data.locale,
    consented_at: new Date().toISOString(),
    legal_version: LEGAL_VERSION,
  });
  if (error) {
    console.error("[booking] insert failed:", error.message);
    return { ok: false, error: "unavailable" };
  }

  await notifyOwner(data);
  return { ok: true };
}
