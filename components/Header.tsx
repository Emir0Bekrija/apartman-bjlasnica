"use client";

import { useState } from "react";
import type { Dictionary, Locale } from "@/lib/i18n";

type Props = {
  locale: Locale;
  t: Dictionary["nav"];
  localeNames: Record<Locale, string>;
};

const sections = ["apartment", "location", "olympic", "mountain", "coffee", "reviews", "booking"] as const;

export function Header({ locale, t, localeNames }: Props) {
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const close = () => {
    setOpen(false);
    setLangOpen(false);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        // `scrolled:` comes from <html data-scrolled>, set before hydration (see app/[locale]/layout.tsx)
        open ? "bg-night/90 shadow-lg backdrop-blur-md" : "bg-transparent scrolled:bg-night/90 scrolled:shadow-lg scrolled:backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:h-20">
        <a href={`/${locale}`} className="flex items-center gap-3" onClick={close}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mascot/medo-small.webp" alt="" width={36} height={39} className="h-9 w-auto" />
          <span className="font-display text-lg leading-none text-snow">
            Bjelašnica
            <span className="block text-[0.65rem] font-sans uppercase tracking-[0.25em] text-ochre">Winter Park</span>
          </span>
        </a>

        <nav className="hidden items-center gap-6 xl:flex">
          {sections.map((s) => (
            <a key={s} href={`#${s}`} className="text-sm text-stone/85 transition hover:text-led">
              {t[s]}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              aria-label={t.language}
              aria-expanded={langOpen}
              className="rounded-full border border-stone/30 px-3 py-1.5 text-sm uppercase text-stone transition hover:border-led hover:text-led"
            >
              {locale}
            </button>
            {langOpen && (
              <ul className="absolute end-0 z-10 mt-2 w-40 overflow-hidden rounded-xl bg-night/95 py-1 shadow-xl ring-1 ring-white/10">
                {(Object.keys(localeNames) as Locale[]).map((l) => (
                  <li key={l}>
                    <a
                      href={`/${l}`}
                      hrefLang={l}
                      className={`block px-4 py-2 text-sm hover:bg-white/10 ${l === locale ? "text-led" : "text-stone"}`}
                    >
                      {localeNames[l]}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <a
            href="#booking"
            className="hidden rounded-full bg-cilim px-5 py-2 text-sm font-semibold text-snow shadow-led transition hover:bg-cilim-dark sm:inline-block"
          >
            {t.bookNow}
          </a>
          <button
            type="button"
            className="rounded-full p-2 text-stone xl:hidden"
            aria-label={t.menu}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-white/10 px-5 pb-6 xl:hidden">
          {[...sections, "contact" as const].map((s) => (
            <a key={s} href={`#${s}`} onClick={close} className="block py-3 text-lg text-stone hover:text-led">
              {t[s]}
            </a>
          ))}
        </nav>
      )}
      <div className={`led-line transition-opacity opacity-0 scrolled:opacity-60`} />
    </header>
  );
}
