import type { Dictionary } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import type { Media } from "@/lib/content/schema";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";
import { FireplaceToggle } from "@/components/FireplaceToggle";
import { Gallery } from "@/components/Gallery";
import { VideoBlock } from "@/components/VideoBlock";
import { BathIcon, BedIcon, FireIcon, KitchenIcon, LedIcon, SofaIcon } from "@/components/Icons";

export function Apartment({ t, media, maxGuests }: { t: Dictionary["apartment"]; media: Media; maxGuests: number }) {
  const f = t.features;
  const features = [
    { key: "living", Icon: BedIcon, ...f.living },
    { key: "sofa", Icon: SofaIcon, ...f.sofa },
    { key: "fireplace", Icon: FireIcon, ...f.fireplace },
    { key: "kitchen", Icon: KitchenIcon, ...f.kitchen },
    { key: "bathroom", Icon: BathIcon, ...f.bathroom },
    { key: "led", Icon: LedIcon, ...f.led },
  ];

  return (
    <section id="apartment" className="relative bg-stone-light pb-32 pt-20 sm:pb-40 lg:pb-48 lg:pt-28">
      <div className="mx-auto max-w-7xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow={t.eyebrow} title={t.title} text={t.intro} />
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full bg-charcoal px-5 py-2.5 text-sm font-semibold text-ochre-light">
              <BedIcon width={18} height={18} /> {fmt(t.sleeps, { n: maxGuests })}
            </span>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ key, Icon, title, text }, i) => (
            <Reveal key={key} delay={i * 0.06}>
              <article className="group relative h-full overflow-hidden rounded-3xl bg-snow p-7 shadow-soft transition hover:-translate-y-1">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cilim via-ochre to-cilim opacity-0 transition group-hover:opacity-100" />
                <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-charcoal text-led">
                  <Icon />
                </div>
                <h3 className="font-display text-xl text-charcoal">{title}</h3>
                <p className="mt-2 leading-relaxed text-charcoal/70">{text}</p>
                {key === "fireplace" && <FireplaceToggle on={f.fireplace.on} off={f.fireplace.off} />}
              </article>
            </Reveal>
          ))}
        </div>

        <div className="mt-20">
          <h3 className="mb-6 font-display text-3xl text-charcoal">{t.gallery}</h3>
          <Reveal>
            <Gallery
              items={media.gallery}
              labels={{ photoSoon: t.photoSoon, close: t.close, prev: t.prev, next: t.next }}
              placeholderLabels={features.map((x) => x.title)}
            />
          </Reveal>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          {[
            { title: t.videoTitle, url: media.apartmentVideo },
            { title: t.droneTitle, url: media.droneVideo },
          ].map((v) => (
            <Reveal key={v.title}>
              <h3 className="mb-4 font-display text-2xl text-charcoal">{v.title}</h3>
              <div className="relative aspect-video overflow-hidden rounded-3xl bg-charcoal shadow-soft">
                {v.url ? (
                  <VideoBlock url={v.url} title={v.title} />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-3 text-stone">
                    <div className="slats absolute inset-y-0 start-0 w-16 opacity-50" />
                    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="text-ochre" aria-hidden>
                      <rect x="3" y="6" width="13" height="12" rx="2" />
                      <path d="m16 10 5-3v10l-5-3" />
                    </svg>
                    <p className="text-sm uppercase tracking-widest text-stone/70">{t.videoSoon}</p>
                  </div>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
