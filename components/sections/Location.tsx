import Image from "next/image";
import type { Dictionary } from "@/lib/i18n";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";
import { CheckIcon, PinIcon } from "@/components/Icons";
import { LocationMap } from "@/components/LocationMap";
import type { Contact } from "@/lib/content/schema";

export function Location({ t, contact }: { t: Dictionary["location"]; contact: Contact }) {
  const { mapUrl } = contact;
  return (
    <section id="location" className="relative isolate overflow-hidden bg-snow pb-32 pt-20 sm:pb-40 lg:pb-48 lg:pt-28">
      <div className="cilim-texture-light absolute inset-0 -z-10 opacity-[0.1]" />
      <div className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHeading eyebrow={t.eyebrow} title={t.title} text={t.text} />
          <Reveal>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {t.highlights.map((h) => (
                <li key={h} className="flex items-start gap-3 text-charcoal/80">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ochre/20 text-walnut">
                    <CheckIcon width={14} height={14} strokeWidth={2.5} />
                  </span>
                  {h}
                </li>
              ))}
            </ul>
            {mapUrl && (
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-charcoal px-6 py-3 font-semibold text-snow transition hover:bg-night hover:text-led"
              >
                <PinIcon width={18} height={18} /> {t.openMap}
              </a>
            )}
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="grid grid-cols-6 grid-rows-6 gap-4 sm:h-[34rem]">
            <div className="relative col-span-6 row-span-3 aspect-[16/9] overflow-hidden rounded-[2rem] border-8 border-white shadow-soft sm:col-span-4 sm:aspect-auto">
              <Image src="/images/building-back.jpg" alt="Winter Park Residence: the ochre and charcoal facade" fill sizes="(min-width:1024px) 35vw, 100vw" className="object-cover" />
            </div>
            <div className="relative col-span-3 row-span-3 aspect-square overflow-hidden rounded-[2rem] border-8 border-white shadow-soft sm:col-span-2 sm:aspect-auto">
              <Image src="/images/building-winter.jpg" alt="The residence in winter, surrounded by snow" fill sizes="(min-width:1024px) 18vw, 50vw" className="object-cover" />
            </div>
            <div className="relative col-span-3 row-span-3 aspect-square overflow-hidden rounded-[2rem] border-8 border-white shadow-soft sm:col-span-2 sm:aspect-auto">
              <div className="slats absolute inset-0" />
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-night/80 to-transparent p-5">
                <p className="font-display text-2xl text-snow">1270 – 2067 m</p>
                <p className="text-sm text-stone/70">Bjelašnica</p>
              </div>
            </div>
            <div className="relative col-span-6 row-span-3 aspect-[16/9] overflow-hidden rounded-[2rem] border-8 border-white shadow-soft sm:col-span-4 sm:aspect-auto">
              <Image src="/images/entrance.jpg" alt="Stone-clad lobby with a window seat and forest view" fill sizes="(min-width:1024px) 35vw, 100vw" className="object-cover" />
            </div>
          </div>
        </Reveal>
      </div>
      <Reveal className="mx-auto mt-14 max-w-7xl px-5">
        <div className="overflow-hidden rounded-[2rem] border-8 border-white shadow-soft">
          <LocationMap lat={contact.lat} lng={contact.lng} title="Winter Park Residence" address={contact.address} directionsLabel={t.directions} />
        </div>
      </Reveal>
    </section>
  );
}
