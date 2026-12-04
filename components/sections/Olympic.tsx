import Image from "next/image";
import type { Dictionary } from "@/lib/i18n";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";

export function Olympic({ t }: { t: Dictionary["olympic"] }) {
  return (
    <section id="olympic" className="relative isolate overflow-hidden bg-[var(--sky-top)] py-20 text-snow lg:py-28">
      {/* giant gold year in the background (dimmer on small screens, where it sits behind the text) */}
      <p
        aria-hidden
        className="pointer-events-none absolute -end-10 top-6 -z-10 select-none bg-gradient-to-b from-ochre-light to-ochre bg-clip-text font-display text-[12rem] leading-none text-transparent opacity-40 drop-shadow-[0_0_30px_rgba(201,162,74,0.35)] sm:text-[18rem] sm:opacity-70 lg:text-[22rem] lg:opacity-100"
        style={{ WebkitTextStroke: "1px rgba(226,196,124,0.6)" }}
      >
        1984
      </p>

      <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 lg:grid-cols-2">
        <div>
          <SectionHeading eyebrow={t.eyebrow} title={t.title} dark />
          <Reveal>
            <p className="mt-6 text-lg leading-relaxed text-stone/80">{t.p1}</p>
            <p className="mt-4 text-lg leading-relaxed text-stone/80">{t.p2}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {["Bjelašnica", "Jahorina", "Igman", "Trebević"].map((m) => (
                <span
                  key={m}
                  className={`rounded-full px-4 py-1.5 text-sm ${
                    m === "Bjelašnica" ? "bg-ochre font-semibold text-night shadow-led" : "border border-white/15 text-stone/80"
                  }`}
                >
                  {m}
                </span>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="relative mx-auto max-w-md">
            <div className="absolute inset-8 -z-10 rounded-full bg-gradient-to-br from-bosnia/50 to-ochre/40 blur-3xl" />
            <div className="relative rounded-[2.5rem] border border-white/10 bg-white/5 p-8 backdrop-blur-sm">
              <Image
                src="/mascot/medo.webp"
                alt="Medo Tevo, the apartment's bear mascot, waving a Bosnian flag"
                width={924}
                height={1000}
                sizes="(min-width:1024px) 28rem, 80vw"
                className="mx-auto w-64 drop-shadow-[0_20px_30px_rgba(0,0,0,0.45)] sm:w-80"
              />
              <h3 className="mt-6 font-display text-3xl text-ochre-light">{t.mascotTitle}</h3>
              {t.mascotText.map((p, i) => (
                <p key={i} className="mt-3 leading-relaxed text-stone/80">
                  {p}
                </p>
              ))}
              <p className="mt-4 text-xs text-stone/50">{t.mascotNote}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
