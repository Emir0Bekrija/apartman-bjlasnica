import type { Dictionary, Locale } from "@/lib/i18n";
import { SectionHeading } from "@/components/SectionHeading";
import { BjelasnicaMap } from "@/components/bjelasnica/BjelasnicaMap";
import { Reveal } from "@/components/Reveal";

export function Mountain({ t, locale, apartment }: { t: Dictionary["mountain"]; locale: Locale; apartment: { lat: number; lng: number } }) {
  return (
    <section
      id="mountain"
      className="relative isolate bg-[linear-gradient(to_bottom,var(--slope-snow)_0%,#eaf0f8_30%,var(--color-snow)_70%)] pb-32 pt-10 sm:pb-40 lg:pb-48 lg:pt-12"
    >
      {/* the groomed snow of the ski run carries on under the heading and the map */}
      <div aria-hidden className="piste-snow absolute inset-0 -z-10" />
      <div className="mx-auto max-w-7xl px-5">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} text={t.text} />
        <Reveal className="mt-12">
          <BjelasnicaMap locale={locale} apartment={apartment} apartmentLabel={t.apartment} />
        </Reveal>
      </div>
    </section>
  );
}
