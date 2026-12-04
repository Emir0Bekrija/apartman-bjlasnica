import { getServiceClient } from "@/lib/supabase/admin";

/**
 * iCal feed of confirmed direct bookings.
 * Import this URL in Airbnb and Booking.com so they block these dates.
 */
export async function GET() {
  const client = getServiceClient();
  const rows = client
    ? ((await client.from("booking_requests").select("id,check_in,check_out,created_at").eq("status", "confirmed")).data ?? [])
    : [];

  const day = (d: string) => d.replaceAll("-", "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Apartman Bjelasnica//Direct bookings//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Apartman Bjelašnica (direct)",
    ...rows.flatMap((r) => [
      "BEGIN:VEVENT",
      `UID:${r.id}@apartman-bjelasnica`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day(r.check_in)}`,
      `DTEND;VALUE=DATE:${day(r.check_out)}`,
      "SUMMARY:Reserved (direct booking)",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];

  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=600",
    },
  });
}
