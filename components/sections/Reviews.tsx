import type { Dictionary, Locale } from "@/lib/i18n";
import { fmt, localeTags } from "@/lib/i18n";
import type { Platforms, Review } from "@/lib/content/schema";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";
import { StarIcon } from "@/components/Icons";
import { KilimBand } from "@/components/KilimPattern";

const platformName = { airbnb: "Airbnb", booking: "Booking.com" } as const;
const platformMax = { airbnb: 5, booking: 10 } as const;

export function Reviews({
  t,
  locale,
  platforms,
  reviews,
}: {
  t: Dictionary["reviews"];
  locale: Locale;
  platforms: Platforms;
  reviews: Review[];
}) {
  const dateFmt = new Intl.DateTimeFormat(localeTags[locale], { month: "long", year: "numeric" });
  const numFmt = new Intl.NumberFormat(localeTags[locale], { maximumFractionDigits: 2 });

  return (
    <section id="reviews" className="relative bg-stone-light py-24 lg:py-32">
      <KilimBand id="reviews-kilim" height={32} className="absolute inset-x-0 top-0" />
      <div className="mx-auto max-w-7xl px-5">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} center />

        <div className="mx-auto mt-12 grid max-w-3xl gap-5 sm:grid-cols-2">
          {(["airbnb", "booking"] as const).map((p, i) => (
            <Reveal key={p} delay={i * 0.1}>
              <a
                href={platforms[p].url || undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-5 rounded-3xl bg-snow p-6 shadow-soft transition hover:-translate-y-1"
              >
                <div
                  className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl text-snow ${
                    p === "airbnb" ? "bg-[#e0565b]" : "bg-[#1a3f8f]"
                  }`}
                >
                  <span className="text-3xl font-bold leading-none">{numFmt.format(platforms[p].score)}</span>
                  <span className="mt-1 text-[0.65rem] opacity-80">{fmt(t.outOf, { max: platformMax[p] })}</span>
                </div>
                <div>
                  <p className="font-display text-2xl text-charcoal">{platformName[p]}</p>
                  <p className="text-sm text-charcoal/60">{fmt(t.count, { n: platforms[p].reviewCount })}</p>
                  <p className="mt-1 text-sm font-medium text-walnut group-hover:underline">
                    {fmt(t.readAll, { platform: platformName[p] })} →
                  </p>
                </div>
              </a>
            </Reveal>
          ))}
        </div>

        {reviews.length > 0 && (
          <div className="mt-14 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-6 [scrollbar-width:thin]">
            {reviews.map((r) => {
              const stars = Math.round((r.rating / platformMax[r.platform]) * 5);
              const d = r.date ? new Date(r.date) : null;
              return (
                <figure
                  key={r.id}
                  className="relative flex w-[min(85vw,380px)] shrink-0 snap-start flex-col rounded-3xl bg-snow p-7 shadow-soft"
                >
                  <span aria-hidden className="absolute end-6 top-2 font-display text-7xl leading-none text-ochre/25">
                    &ldquo;
                  </span>
                  <div className="flex gap-0.5 text-ochre" aria-label={`${r.rating}/${platformMax[r.platform]}`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <StarIcon key={i} width={18} height={18} className={i < stars ? "" : "opacity-25"} />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 leading-relaxed text-charcoal/80">{r.text}</blockquote>
                  <figcaption className="mt-6 flex items-center justify-between gap-3 border-t border-charcoal/10 pt-4 text-sm">
                    <span>
                      <span className="font-semibold text-charcoal">{r.author}</span>
                      {r.country && <span className="text-charcoal/50"> · {r.country}</span>}
                    </span>
                    <span className="shrink-0 text-xs text-charcoal/50">
                      {platformName[r.platform]}
                      {d && !Number.isNaN(d.getTime()) ? ` · ${dateFmt.format(d)}` : ""}
                    </span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
