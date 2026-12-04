"use client";

import { useCallback, useEffect, useState } from "react";
import type { GalleryItem } from "@/lib/content/schema";
import { CameraIcon } from "./Icons";

type Labels = { photoSoon: string; close: string; prev: string; next: string };

const placeholderTitles = ["living", "sofa", "fireplace", "kitchen", "bathroom", "led"];

/** Photo grid with a keyboard-friendly lightbox. Shows styled placeholders until photos are added in /admin. */
export function Gallery({ items, labels, placeholderLabels }: { items: GalleryItem[]; labels: Labels; placeholderLabels: string[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const close = useCallback(() => setIndex(null), []);
  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [index, close, step]);

  if (items.length === 0) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {placeholderTitles.map((key, i) => (
          <div
            key={key}
            className={`relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-3xl bg-gradient-to-br from-walnut/90 to-charcoal p-6 text-center text-stone ${
              i === 0 ? "col-span-2 row-span-2 min-h-72 md:min-h-96" : "min-h-40"
            }`}
          >
            <div className="cilim-texture absolute inset-0 opacity-10" />
            <div className="led-line absolute inset-x-6 top-4 opacity-60" />
            <CameraIcon className="relative h-8 w-8 text-ochre" />
            <p className="relative font-display text-lg text-snow">{placeholderLabels[i]}</p>
            <p className="relative text-xs uppercase tracking-widest text-stone/60">{labels.photoSoon}</p>
          </div>
        ))}
      </div>
    );
  }

  const current = index === null ? null : items[index];

  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setIndex(i)}
            className={`group relative overflow-hidden rounded-3xl bg-charcoal ${i === 0 ? "col-span-2 row-span-2 aspect-square md:aspect-auto" : "aspect-[4/3]"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.src} alt={item.alt} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-night/50 to-transparent opacity-0 transition group-hover:opacity-100" />
          </button>
        ))}
      </div>

      {current && (
        <div role="dialog" aria-modal="true" aria-label={current.alt} className="fixed inset-0 z-[60] flex items-center justify-center bg-night/95 p-4" onClick={close}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.src} alt={current.alt} className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
          <button type="button" onClick={close} className="absolute end-5 top-5 rounded-full bg-white/10 px-4 py-2 text-snow hover:bg-white/20">
            {labels.close} ✕
          </button>
          {items.length > 1 && (
            <>
              <button type="button" aria-label={labels.prev} onClick={(e) => (e.stopPropagation(), step(-1))} className="absolute start-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-4 text-2xl text-snow hover:bg-white/20">
                ‹
              </button>
              <button type="button" aria-label={labels.next} onClick={(e) => (e.stopPropagation(), step(1))} className="absolute end-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-4 text-2xl text-snow hover:bg-white/20">
                ›
              </button>
            </>
          )}
          {current.alt && <p className="absolute bottom-6 text-center text-stone">{current.alt}</p>}
        </div>
      )}
    </>
  );
}
