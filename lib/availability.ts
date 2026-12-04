import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getIcal } from "@/lib/content";
import { getServiceClient } from "@/lib/supabase/admin";

/** A booked range: `start` is the first booked night, `end` is the check-out day (exclusive). */
export type BusyRange = { start: string; end: string; source: "airbnb" | "booking" | "direct" };

export type Availability = { ranges: BusyRange[]; syncedAt: string | null };

export const AVAILABILITY_TAG = "availability";

/** Turn an iCal DTSTART/DTEND value into YYYY-MM-DD. */
function icsDate(value: string): string | null {
  const m = value.match(/(\d{4})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/** Minimal iCal parser: Airbnb and Booking.com export all-day VEVENTs. */
export function parseIcs(text: string): { start: string; end: string }[] {
  // Unfold folded lines (RFC 5545 §3.1).
  const lines = text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const events: { start: string; end: string }[] = [];
  let cur: { start?: string; end?: string } | null = null;
  for (const line of lines) {
    if (line.startsWith("BEGIN:VEVENT")) cur = {};
    else if (line.startsWith("END:VEVENT")) {
      if (cur?.start) {
        // Missing DTEND on an all-day event means one night.
        const end = cur.end ?? addDays(cur.start, 1);
        if (end > cur.start) events.push({ start: cur.start, end });
      }
      cur = null;
    } else if (cur) {
      const [rawKey, ...rest] = line.split(":");
      const key = rawKey.split(";")[0];
      const val = rest.join(":");
      if (key === "DTSTART") cur.start = icsDate(val) ?? undefined;
      if (key === "DTEND") cur.end = icsDate(val) ?? undefined;
    }
  }
  return events;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function fetchFeed(url: string, source: "airbnb" | "booking"): Promise<BusyRange[]> {
  if (!url) return [];
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "apartment-calendar-sync/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseIcs(await res.text()).map((e) => ({ ...e, source }));
  } catch (err) {
    console.error(`[availability] ${source} feed failed:`, (err as Error).message);
    return [];
  }
}

async function directBookings(): Promise<BusyRange[]> {
  const client = getServiceClient();
  if (!client) return [];
  const { data, error } = await client
    .from("booking_requests")
    .select("check_in,check_out")
    .eq("status", "confirmed");
  if (error) {
    console.error("[availability] direct bookings failed:", error.message);
    return [];
  }
  return data.map((r) => ({ start: r.check_in, end: r.check_out, source: "direct" as const }));
}

/** Merged busy ranges from Airbnb, Booking.com and confirmed direct bookings, refreshed hourly. */
export async function getAvailability(): Promise<Availability> {
  "use cache";
  cacheTag(AVAILABILITY_TAG);
  cacheLife("hours");

  const ical = await getIcal();
  const [a, b, d] = await Promise.all([
    fetchFeed(ical.airbnb, "airbnb"),
    fetchFeed(ical.booking, "booking"),
    directBookings(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const ranges = [...a, ...b, ...d].filter((r) => r.end > today).sort((x, y) => x.start.localeCompare(y.start));
  return { ranges, syncedAt: new Date().toISOString() };
}

/** True if [checkIn, checkOut) overlaps any busy range. */
export function overlapsBusy(ranges: { start: string; end: string }[], checkIn: string, checkOut: string) {
  return ranges.some((r) => checkIn < r.end && r.start < checkOut);
}
