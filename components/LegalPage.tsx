import type { Metadata } from "next";
import type { Dictionary, Locale } from "@/lib/i18n";
import { fmt, locales, localeTags } from "@/lib/i18n";
import type { Contact as ContactInfo } from "@/lib/content/schema";
import { LEGAL_VERSION } from "@/lib/legal";
import { KilimBand } from "@/components/KilimPattern";
import { Contact } from "@/components/sections/Contact";

export type LegalKind = "privacy" | "terms";

/** Title, canonical URL and hreflang alternates for a legal page. */
export function legalMetadata(t: Dictionary, locale: Locale, kind: LegalKind): Metadata {
  return {
    title: `${t.legal[kind].title} · ${t.meta.title}`,
    description: t.legal[kind].intro,
    alternates: {
      canonical: `/${locale}/${kind}`,
      languages: {
        ...Object.fromEntries(locales.map((l) => [localeTags[l], `/${l}/${kind}`])),
        "x-default": `/en/${kind}`,
      },
    },
  };
}

/** Privacy Policy / Terms of Service page, in the site's look. */
export function LegalPage({ t, locale, kind, contact }: { t: Dictionary; locale: Locale; kind: LegalKind; contact: ContactInfo }) {
  const doc = t.legal[kind];
  const date = new Intl.DateTimeFormat(localeTags[locale], { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${LEGAL_VERSION}T00:00:00Z`),
  );

  // "{email}" in the texts becomes a mail link (or a link to the contact footer if no email is set)
  const contactLink = contact.email ? (
    <a href={`mailto:${contact.email}`} className="font-semibold text-cilim underline underline-offset-2 hover:text-cilim-dark" dir="ltr">
      {contact.email}
    </a>
  ) : (
    <a href="#contact" className="font-semibold text-cilim underline underline-offset-2 hover:text-cilim-dark">
      {t.contact.title}
    </a>
  );
  const withEmail = (text: string) =>
    text.split("{email}").map((part, i, all) => (
      <span key={i}>
        {part}
        {i < all.length - 1 && contactLink}
      </span>
    ));

  return (
    <>
      <header className="relative isolate overflow-hidden bg-night text-snow">
        <div className="cilim-texture absolute inset-0 -z-10 opacity-[0.06]" />
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-5 sm:h-20">
          <a href={`/${locale}`} className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mascot/medo-small.webp" alt="" width={36} height={39} className="h-9 w-auto" />
            <span className="font-display text-lg leading-none text-snow">
              Bjelašnica
              <span className="block font-sans text-[0.65rem] uppercase tracking-[0.25em] text-ochre">Winter Park</span>
            </span>
          </a>
          <a href={`/${locale}`} className="rounded-full border border-white/15 px-4 py-2 text-sm text-stone transition hover:border-led hover:text-led">
            <span className="inline-block rtl:rotate-180" aria-hidden>
              ←
            </span>{" "}
            {t.legal.back}
          </a>
        </div>
        <div className="mx-auto max-w-4xl px-5 pb-14 pt-10 sm:pb-20 sm:pt-14">
          <h1 className="font-display text-4xl sm:text-5xl">{doc.title}</h1>
          <p className="mt-3 text-sm text-ochre">{fmt(t.legal.updated, { date })}</p>
          <p className="mt-6 max-w-2xl text-lg text-stone/80">{doc.intro}</p>
        </div>
        <KilimBand id={`legal-${kind}-kilim`} height={32} />
      </header>

      <main className="bg-stone-light">
        <div className="mx-auto grid max-w-4xl gap-10 px-5 py-16 sm:py-20">
          {doc.sections.map((s, i) => (
            <section key={s.title} className="grid gap-3">
              <h2 className="flex items-baseline gap-3 font-display text-2xl text-charcoal">
                <span className="text-base text-ochre">{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </h2>
              {s.body.map((p, j) => (
                <p key={j} className="max-w-3xl leading-relaxed text-charcoal/80">
                  {withEmail(p)}
                </p>
              ))}
            </section>
          ))}
        </div>
      </main>

      <Contact t={t.contact} footer={t.footer} contact={contact} locale={locale} />
    </>
  );
}
