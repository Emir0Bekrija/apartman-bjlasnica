"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";

type Level = "easy" | "medium" | "hard";
const levelColor: Record<Level, string> = { easy: "#2563eb", medium: "#c0392b", hard: "#1c1b1f" };

type RunKey = keyof Dictionary["mountain"]["runs"];
const runs: { key: RunKey; level: Level; d: string }[] = [
  { key: "olympic", level: "hard", d: "M640 96 C 612 180, 690 238, 622 318 S 560 430, 598 498" },
  { key: "giant", level: "medium", d: "M602 128 C 540 200, 522 258, 472 330 S 420 440, 452 500" },
  { key: "ridge", level: "medium", d: "M702 142 C 782 210, 822 282, 782 360 S 720 442, 742 502" },
  { key: "forest", level: "easy", d: "M824 206 C 902 280, 942 350, 902 420 S 862 478, 882 508" },
  { key: "beginner", level: "easy", d: "M372 436 C 420 452, 470 470, 520 506" },
];

const trees = Array.from({ length: 46 }, (_, i) => {
  // deterministic pseudo-random spread along the lower slopes
  const x = 40 + ((i * 263) % 1120);
  const slope = x < 640 ? 470 - (x / 640) * 120 : 350 + ((x - 640) / 560) * 80;
  const y = slope + 60 + ((i * 37) % 70);
  const s = 0.7 + ((i * 13) % 10) / 14;
  return { x, y: Math.min(y, 540), s };
});

/** Illustrated panorama of Bjelašnica with animated ski runs. */
export function MountainMap({ t }: { t: Dictionary["mountain"] }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<RunKey | null>(null);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_18rem] lg:items-center">
      <div className="relative overflow-hidden rounded-[2rem] border-8 border-white bg-white shadow-soft">
        <svg viewBox="0 0 1200 560" className="block h-auto w-full" role="img" aria-label={t.title}>
          <defs>
            <linearGradient id="mm-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9fb7cf" />
              <stop offset="0.6" stopColor="#dfe7ee" />
              <stop offset="1" stopColor="#faf7f2" />
            </linearGradient>
            <linearGradient id="mm-snow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#dfe6ee" />
            </linearGradient>
            <radialGradient id="mm-sun" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffd79a" stopOpacity="0.9" />
              <stop offset="1" stopColor="#ffd79a" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1200" height="560" fill="url(#mm-sky)" />
          <circle cx="980" cy="110" r="120" fill="url(#mm-sun)" />
          {/* distant ridges */}
          <path d="M0 380 L120 300 L260 330 L380 250 L500 290 L560 260 L700 300 L860 220 L1000 280 L1100 240 L1200 290 V560 H0Z" fill="#b7c5d4" opacity="0.7" />
          {/* main mountain */}
          <path d="M0 470 L180 362 L330 300 L460 192 L560 140 L640 90 L720 150 L820 202 L960 270 L1080 330 L1200 380 V560 H0Z" fill="url(#mm-snow)" />
          {/* shaded eastern face */}
          <path d="M640 90 L720 150 L820 202 L960 270 L1080 330 L1200 380 V560 H760 L700 360 Z" fill="#cdd7e2" opacity="0.55" />
          {/* summit marker */}
          <g>
            <line x1="640" y1="90" x2="640" y2="56" stroke="#2b2b2e" strokeWidth="2" />
            <path d="M640 56 L664 64 L640 72Z" fill="#9e2b25" />
            <text x="652" y="48" fontSize="18" fill="#2b2b2e" fontWeight="600">{t.summit}</text>
          </g>

          {/* ski lifts */}
          <g stroke="#6b4423" strokeWidth="1.5" strokeDasharray="2 6" opacity="0.7">
            <line x1="560" y1="505" x2="636" y2="102" />
            <line x1="760" y1="505" x2="820" y2="210" />
          </g>

          {/* runs */}
          {runs.map((r, i) => {
            const dim = active && active !== r.key;
            return (
              <g key={r.key} opacity={dim ? 0.25 : 1} style={{ transition: "opacity .3s" }}>
                <path d={r.d} fill="none" stroke="#fff" strokeWidth={active === r.key ? 14 : 10} strokeLinecap="round" />
                <motion.path
                  d={r.d}
                  fill="none"
                  stroke={levelColor[r.level]}
                  strokeWidth={active === r.key ? 7 : 5}
                  strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 1.8, delay: 0.25 * i, ease: "easeInOut" }}
                  onMouseEnter={() => setActive(r.key)}
                  onMouseLeave={() => setActive(null)}
                />
              </g>
            );
          })}

          {/* forest */}
          {trees.map((tr, i) => (
            <path key={i} transform={`translate(${tr.x} ${tr.y}) scale(${tr.s})`} d="M0 -26 L10 -6 L5 -6 L13 8 L-13 8 L-5 -6 L-10 -6Z" fill={i % 3 ? "#2f4a3a" : "#3c5c48"} />
          ))}

          {/* base village + our apartment */}
          <g>
            <rect x="600" y="500" width="70" height="34" rx="6" fill="#2b2b2e" />
            <rect x="606" y="506" width="18" height="22" rx="3" fill="#c9a24a" />
            <rect x="630" y="506" width="12" height="10" fill="#ffd79a" />
            <rect x="648" y="506" width="12" height="10" fill="#ffd79a" />
            <motion.g
              animate={reduce ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            >
              <path d="M635 470 c-12 0 -20 9 -20 20 c0 14 20 30 20 30 s20 -16 20 -30 c0 -11 -8 -20 -20 -20z" fill="#9e2b25" />
              <circle cx="635" cy="490" r="7" fill="#faf7f2" />
            </motion.g>
          </g>
        </svg>
        <p className="absolute bottom-3 end-4 rounded-full bg-white/80 px-3 py-1 text-xs text-charcoal/60">{t.note}</p>
      </div>

      <div>
        {/* Medo on his skis at the foot of the runs: he tells you which one you are looking at */}
        <div className="relative mb-4 flex items-end gap-3">
          <motion.div
            className="relative w-32 shrink-0 sm:w-36 lg:w-40"
            animate={reduce || !active ? { y: 0 } : { y: [0, -6, 0] }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <div aria-hidden className="absolute inset-x-1 -bottom-1 h-4 rounded-[50%] bg-[#6f8fbf]/25 blur-[6px]" />
            <Image
              src="/mascot/medo-skije.webp"
              alt={t.medo.alt}
              width={568}
              height={700}
              sizes="(min-width: 1024px) 10rem, (min-width: 640px) 9rem, 8rem"
              className="relative h-auto w-full drop-shadow-[0_10px_14px_rgba(40,60,100,0.25)]"
            />
          </motion.div>
          <div className="relative mb-10 min-h-[4.5rem] flex-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm text-charcoal shadow-sm rtl:rounded-bl-2xl rtl:rounded-br-sm">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={active ?? "idle"}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                {active ? (
                  <>
                    <span className="font-semibold">{t.runs[active]}</span>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-charcoal/60">
                      <span className="h-2 w-2 rounded-full" style={{ background: levelColor[runs.find((r) => r.key === active)!.level] }} />
                      {t.legend[runs.find((r) => r.key === active)!.level]}
                    </span>
                  </>
                ) : (
                  t.medo.note
                )}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
        <ul className="space-y-2">
          {runs.map((r) => (
            <li key={r.key}>
              <button
                type="button"
                onMouseEnter={() => setActive(r.key)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(r.key)}
                onBlur={() => setActive(null)}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-start transition ${
                  active === r.key ? "bg-charcoal text-snow" : "bg-white text-charcoal shadow-sm"
                }`}
              >
                <span className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white" style={{ background: levelColor[r.level] }} />
                <span className="font-medium">{t.runs[r.key]}</span>
                <span className="ms-auto text-xs opacity-60">{t.legend[r.level]}</span>
              </button>
            </li>
          ))}
          <li className="flex items-center gap-3 px-4 pt-3 text-sm text-charcoal/70">
            <span className="h-3 w-3 rounded-full bg-cilim" /> {t.apartment}
          </li>
        </ul>
      </div>
    </div>
  );
}
