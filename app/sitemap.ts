import type { MetadataRoute } from "next";
import { locales, localeTags } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = (path: string) => Object.fromEntries(locales.map((l) => [localeTags[l], `${siteUrl}/${l}${path}`]));
  const home = locales.map((l) => ({
    url: `${siteUrl}/${l}`,
    changeFrequency: "weekly" as const,
    priority: l === "en" ? 1 : 0.9,
    alternates: { languages: languages("") },
  }));
  const legal = (["/privacy", "/terms"] as const).flatMap((path) =>
    locales.map((l) => ({
      url: `${siteUrl}/${l}${path}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
      alternates: { languages: languages(path) },
    })),
  );
  return [...home, ...legal];
}
