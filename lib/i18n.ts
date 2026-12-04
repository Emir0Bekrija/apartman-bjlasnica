import { en, type Dictionary } from "./dictionaries/en";
import { bs } from "./dictionaries/bs";
import { de } from "./dictionaries/de";
import { ar } from "./dictionaries/ar";

export const locales = ["en", "bs", "de", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  en: "English",
  bs: "Bosanski",
  de: "Deutsch",
  ar: "العربية",
};

/** BCP 47 tags used for Intl formatting and hreflang. */
export const localeTags: Record<Locale, string> = {
  en: "en",
  bs: "bs-BA",
  de: "de",
  ar: "ar",
};

const dictionaries: Record<Locale, Dictionary> = { en, bs, de, ar };

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** Replace {name} placeholders. */
export function fmt(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? `{${k}}`));
}

export type { Dictionary };
