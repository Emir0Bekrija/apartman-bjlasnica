import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Fraunces, Inter, Cairo } from "next/font/google";
import "../globals.css";
import { getDictionary, isLocale, locales, localeTags } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";

const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], variable: "--font-fraunces", display: "swap" });
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap" });

/**
 * Runs while the HTML is parsed, long before hydration: flags <html data-scrolled> past 40px,
 * so the header's background (the `scrolled:` variant) is right on the very first paint, also
 * after a reload restores the scroll position.
 */
const SCROLL_FLAG_SCRIPT = `(function(){var d=document.documentElement;function u(){d.toggleAttribute("data-scrolled",window.scrollY>40)}u();addEventListener("scroll",u,{passive:true})})()`;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    metadataBase: new URL(siteUrl),
    title: t.meta.title,
    description: t.meta.description,
    alternates: {
      canonical: `/${locale}`,
      languages: {
        ...Object.fromEntries(locales.map((l) => [localeTags[l], `/${l}`])),
        "x-default": "/en",
      },
    },
    openGraph: {
      type: "website",
      title: t.meta.title,
      description: t.meta.description,
      url: `/${locale}`,
      locale: localeTags[locale],
      images: [{ url: "/images/building-front.jpg", width: 768, height: 768 }],
    },
    icons: { icon: "/mascot/medo-small.webp" },
  };
}

export const viewport: Viewport = {
  themeColor: "#1c1b1f",
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <html
      lang={localeTags[locale]}
      className={`${fraunces.variable} ${inter.variable} ${cairo.variable}`}
      // the inline script below sets data-scrolled before React hydrates
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCROLL_FLAG_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
