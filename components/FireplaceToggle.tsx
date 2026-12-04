"use client";

import { useState } from "react";

/** A tiny decorative fireplace that switches on with a button, just like the real one. */
export function FireplaceToggle({ on: onLabel, off: offLabel }: { on: string; off: string }) {
  const [lit, setLit] = useState(false);
  return (
    <div className="mt-4 flex items-center gap-4">
      <div
        className={`relative h-16 w-28 overflow-hidden rounded-lg border-4 border-charcoal bg-night transition-shadow duration-700 ${
          lit ? "shadow-[0_0_40px_8px_rgba(255,140,40,0.45)]" : ""
        }`}
        aria-hidden
      >
        <div className={`absolute inset-x-2 bottom-1 flex items-end justify-center gap-1 transition-opacity duration-700 ${lit ? "opacity-100" : "opacity-0"}`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="block w-3 origin-bottom animate-flicker rounded-t-full bg-gradient-to-t from-cilim via-led to-yellow-200"
              style={{ height: `${22 + ((i * 7) % 16)}px`, animationDelay: `${i * 0.27}s` }}
            />
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-walnut via-walnut-dark to-walnut" />
      </div>
      <button
        type="button"
        onClick={() => setLit((v) => !v)}
        aria-pressed={lit}
        className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
          lit ? "bg-charcoal text-led shadow-led" : "bg-ochre text-night hover:bg-ochre-light"
        }`}
      >
        {lit ? offLabel : onLabel}
      </button>
    </div>
  );
}
