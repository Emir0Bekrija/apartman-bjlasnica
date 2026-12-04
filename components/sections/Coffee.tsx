import type { Dictionary } from "@/lib/i18n";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";
import { VideoBlock } from "@/components/VideoBlock";

/** Illustrated džezva + fildžan with rising steam. */
function CoffeeSet() {
  return (
    <svg viewBox="0 0 260 180" className="h-auto w-full max-w-xs" aria-hidden>
      {/* tray */}
      <ellipse cx="130" cy="160" rx="120" ry="14" fill="#b07a3a" />
      <ellipse cx="130" cy="156" rx="112" ry="10" fill="#d4a050" />
      {/* džezva */}
      <path d="M40 80 h50 l-6 66 h-38z" fill="#b8682e" />
      <path d="M40 80 h50 l-2 10 h-46z" fill="#d98d4a" />
      <path d="M90 92 h44 a5 5 0 0 1 0 8 h-45z" fill="#6b4423" />
      <path d="M36 80 l-8 -8 h8z" fill="#b8682e" />
      {/* fildžan */}
      <path d="M150 112 h50 l-6 34 h-38z" fill="#faf7f2" />
      <path d="M152 120 h46" stroke="#9e2b25" strokeWidth="4" />
      <path d="M155 132 h40" stroke="#1f3fa8" strokeWidth="2" />
      <ellipse cx="175" cy="112" rx="25" ry="5" fill="#3a2414" />
      {/* sugar + lokum */}
      <rect x="214" y="136" width="12" height="12" rx="2" fill="#fff" />
      <rect x="108" y="138" width="14" height="10" rx="3" fill="#f7c6d0" />
      <rect x="122" y="140" width="12" height="9" rx="3" fill="#fbe3e8" />
      {/* steam */}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${165 + i * 10} 104 q -8 -12 0 -24 q 8 -12 0 -24`}
          fill="none"
          stroke="#faf7f2"
          strokeWidth="3"
          strokeLinecap="round"
          className="animate-steam"
          style={{ animationDelay: `${i * 0.9}s`, transformBox: "fill-box", transformOrigin: "bottom" }}
        />
      ))}
    </svg>
  );
}

export function Coffee({ t, videoUrl }: { t: Dictionary["coffee"]; videoUrl: string }) {
  return (
    <section id="coffee" className="relative isolate overflow-hidden bg-walnut-dark pb-36 pt-20 text-snow sm:pb-44 lg:pb-56 lg:pt-28">
      <div className="cilim-texture absolute inset-0 -z-10 opacity-[0.16]" />
      <div className="absolute -bottom-40 -start-64 -z-10 h-[40rem] w-[40rem]" style={{ background: "radial-gradient(closest-side, rgb(255 179 71 / 0.2), transparent)" }} />

      <div className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-2 lg:items-stretch">
        <div>
          <SectionHeading eyebrow={t.eyebrow} title={t.title} text={t.text} dark />
          <Reveal>
            <ol className="mt-10 grid gap-4 sm:grid-cols-2">
              {t.steps.map((s, i) => (
                <li key={s.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <span className="font-display text-3xl text-ochre">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-2 font-semibold text-snow">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone/75">{s.text}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="flex h-full flex-col">
          <div className={`flex justify-center ${videoUrl ? "" : "lg:my-auto"}`}>
            <CoffeeSet />
          </div>
          {videoUrl && (
            <div className="mt-auto pt-6">
              <h3 className="mb-4 font-display text-2xl text-ochre-light">{t.watch}</h3>
              <div className="relative aspect-video overflow-hidden rounded-3xl border-4 border-ochre/40 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]">
                <VideoBlock url={videoUrl} title={t.title} playLabel={t.play} />
              </div>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
