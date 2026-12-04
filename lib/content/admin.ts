import "server-only";
import { getServiceClient } from "@/lib/supabase/admin";
import { defaultContent, defaultIcal } from "./defaults";
import { contentSchemas, type ContentKey, type Ical, type SiteContent } from "./schema";

export type BookingRequest = {
  id: string;
  created_at: string;
  check_in: string;
  check_out: string;
  guests: number;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  locale: string | null;
  status: "pending" | "confirmed" | "declined";
};

export type AdminData = {
  content: SiteContent & { ical: Ical };
  /** Keys that have been saved at least once (others still show demo data). */
  saved: ContentKey[];
  bookings: BookingRequest[];
  dbError: string | null;
};

/** Uncached read of everything the admin can edit. */
export async function getAdminData(): Promise<AdminData> {
  const client = getServiceClient();
  const content = { ...defaultContent, ical: defaultIcal } as AdminData["content"];
  if (!client) return { content, saved: [], bookings: [], dbError: "SUPABASE_SECRET_KEY is not set." };

  const [rows, bookings] = await Promise.all([
    client.from("site_content").select("key,value"),
    client.from("booking_requests").select("*").order("check_in", { ascending: true }).limit(200),
  ]);
  const saved: ContentKey[] = [];
  for (const row of rows.data ?? []) {
    const key = row.key as ContentKey;
    if (!(key in contentSchemas)) continue;
    const parsed = contentSchemas[key].safeParse(row.value);
    if (parsed.success) {
      (content as Record<string, unknown>)[key] = parsed.data;
      saved.push(key);
    }
  }
  return {
    content,
    saved,
    bookings: (bookings.data ?? []) as BookingRequest[],
    dbError: rows.error?.message ?? bookings.error?.message ?? null,
  };
}
