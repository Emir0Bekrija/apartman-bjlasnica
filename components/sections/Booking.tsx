import type { Dictionary, Locale } from "@/lib/i18n";
import type { Platforms } from "@/lib/content/schema";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";
import { BookingWidget } from "@/components/BookingWidget";

export function Booking({
  t,
  locale,
  platforms,
  maxGuests,
  ranges,
  syncedAt,
}: {
  t: Dictionary["booking"];
  locale: Locale;
  platforms: Platforms;
  maxGuests: number;
  ranges: { start: string; end: string }[];
  syncedAt: string | null;
}) {
  return (
    <section id="booking" className="relative isolate overflow-hidden bg-charcoal pb-32 pt-20 text-snow sm:pb-40 lg:pb-48 lg:pt-28">
      {/* same ćilim texture as the Hero; WoodDivider d1 carries it on under the plank */}
      <div className="cilim-texture absolute inset-0 -z-10 opacity-[0.08]" />
      <div className="absolute -end-64 top-0 -z-10 h-[48rem] w-[48rem]" style={{ background: "radial-gradient(closest-side, rgb(158 43 37 / 0.2), transparent)" }} />
      <div className="mx-auto max-w-7xl px-5">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} text={t.text} dark />
        <Reveal className="mt-12">
          <BookingWidget t={t} locale={locale} ranges={ranges} maxGuests={maxGuests} />
        </Reveal>
        <Reveal className="mt-10 flex flex-wrap items-center gap-4 border-t border-white/10 pt-8">
          <span className="text-stone/70">{t.orBook}</span>
          {platforms.airbnb.url && (
            <a href={platforms.airbnb.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#e0565b] px-6 py-2.5 font-semibold text-white transition hover:brightness-110">
              Airbnb
            </a>
          )}
          {platforms.booking.url && (
            <a href={platforms.booking.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#1a3f8f] px-6 py-2.5 font-semibold text-white transition hover:brightness-110">
              Booking.com
            </a>
          )}
          {syncedAt && (
            <span className="ms-auto text-xs text-stone/40">
              {t.lastSync}: {new Date(syncedAt).toISOString().slice(0, 16).replace("T", " ")} UTC
            </span>
          )}
        </Reveal>
      </div>
    </section>
  );
}
