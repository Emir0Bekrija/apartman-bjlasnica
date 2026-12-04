import Image from "next/image";
import type { Dictionary } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import type { Media, Platforms } from "@/lib/content/schema";
import { SnowCanvas } from "@/components/SnowCanvas";
import { VideoBlock } from "@/components/VideoBlock";
import { StarIcon } from "@/components/Icons";

export function Hero({
  t,
  countLabel,
  media,
  platforms,
}: {
  t: Dictionary["hero"];
  countLabel: string;
  media: Media;
  platforms: Platforms;
}) {
  const badges = [
    { key: "airbnb", name: "Airbnb", score: platforms.airbnb.score, count: platforms.airbnb.reviewCount, color: "bg-[#e0565b]", star: true },
    { key: "booking", name: "Booking.com", score: platforms.booking.score, count: platforms.booking.reviewCount, color: "bg-[#1a3f8f]", star: false },
  ].filter((b) => b.count > 0);

  return (
    <section className="relative isolate overflow-hidden bg-night pb-40 pt-28 text-snow sm:pb-48 sm:pt-36 lg:pb-60">
      {/* ćilim texture + warm LED glow */}
      <div className="cilim-texture absolute inset-0 -z-10 opacity-[0.06]" />
      <div className="absolute -start-72 -top-12 -z-10 h-[50rem] w-[50rem]" style={{ background: "radial-gradient(closest-side, rgb(255 179 71 / 0.16), transparent)" }} />
      <div className="absolute -bottom-40 -end-52 -z-10 h-[44rem] w-[44rem]" style={{ background: "radial-gradient(closest-side, rgb(158 43 37 / 0.26), transparent)" }} />
      <SnowCanvas className="-z-10" />

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 lg:grid-cols-[1.05fr_1fr]">
        <div className="hero-in">
          <h1 className="font-display text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">{t.title}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone/80">{t.subtitle}</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <a href="#booking" className="rounded-full bg-cilim px-7 py-3.5 font-semibold text-snow shadow-led transition hover:-translate-y-0.5 hover:bg-cilim-dark">
              {t.ctaPrimary}
            </a>
            <a href="#apartment" className="rounded-full border border-stone/30 px-7 py-3.5 font-semibold text-stone transition hover:border-led hover:text-led">
              {t.ctaSecondary}
            </a>
          </div>

          {badges.length > 0 && (
            <a href="#reviews" aria-label={t.ratings} className="mt-12 flex flex-wrap gap-3">
              {badges.map((b) => (
                <span key={b.key} className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 py-2 pe-4 ps-2 transition hover:border-led/50">
                  <span className={`flex h-10 min-w-10 items-center justify-center gap-1 rounded-xl px-2 font-bold text-white ${b.color}`}>
                    {b.star && <StarIcon width={14} height={14} />}
                    {b.score}
                  </span>
                  <span className="leading-tight">
                    <span className="block text-sm font-semibold text-snow">{b.name}</span>
                    <span className="block text-xs text-stone/60">{fmt(countLabel, { n: b.count })}</span>
                  </span>
                </span>
              ))}
            </a>
          )}
        </div>

        <div className="hero-in hero-in-delay relative">
          {/* White rounded frame, like the facade of Winter Park Residence */}
          <div className="facade-frame relative aspect-[4/5] overflow-hidden bg-charcoal sm:aspect-[5/5] lg:aspect-[4/5]">
            {media.heroVideo ? (
              <VideoBlock url={media.heroVideo} poster={media.heroPoster} title="Bjelašnica" ambient />
            ) : (
              <Image
                src="/images/building-front.jpg"
                alt="Winter Park Residence on Bjelašnica in winter"
                fill
                priority
                fetchPriority="high"
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="ken-burns object-cover"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/60 via-transparent to-transparent" />
          </div>
          <div className="slats absolute -bottom-6 -start-6 -z-10 h-40 w-40 rounded-3xl opacity-80" />
          <div className="absolute -end-4 -top-4 -z-10 h-full w-full rounded-[2.25rem] border-2 border-ochre/50" />
          <Image
            src="/mascot/medo.webp"
            alt=""
            width={300}
            height={324}
            loading="eager"
            sizes="(min-width: 1024px) 208px, (min-width: 640px) 176px, 144px"
            className="absolute -bottom-10 -start-8 w-36 drop-shadow-[0_15px_25px_rgba(0,0,0,0.5)] sm:w-44 lg:-start-16 lg:w-52"
          />
        </div>
      </div>
    </section>
  );
}
