import { notFound } from "next/navigation";
import { getDictionary, isLocale, localeNames } from "@/lib/i18n";
import { getContent } from "@/lib/content";
import { getAvailability } from "@/lib/availability";
import { siteUrl } from "@/lib/site";
import { Header } from "@/components/Header";
import { SkiRun } from "@/components/SkiRun";
import { WoodDivider } from "@/components/WoodDivider";
import { Hero } from "@/components/sections/Hero";
import { Apartment } from "@/components/sections/Apartment";
import { Location } from "@/components/sections/Location";
import { Olympic } from "@/components/sections/Olympic";
import { Mountain } from "@/components/sections/Mountain";
import { Coffee } from "@/components/sections/Coffee";
import { Social } from "@/components/sections/Social";
import { Reviews } from "@/components/sections/Reviews";
import { Booking } from "@/components/sections/Booking";
import { Contact } from "@/components/sections/Contact";

// Background colour of the section below each divider.
const C = {
  stoneLight: "#f3ebdc",
  snow: "#faf7f2",
  charcoal: "#2b2b2e",
  walnutDark: "#4a2e17",
};

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const t = getDictionary(locale);
  const [content, availability] = await Promise.all([getContent(), getAvailability()]);
  const { platforms } = content;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VacationRental",
    name: t.meta.title,
    description: t.meta.description,
    url: `${siteUrl}/${locale}`,
    image: [`${siteUrl}/images/building-front.jpg`, `${siteUrl}/images/building-back.jpg`],
    address: {
      "@type": "PostalAddress",
      streetAddress: "Winter Park Residence",
      addressLocality: "Bjelašnica",
      addressCountry: "BA",
    },
    containsPlace: {
      "@type": "Accommodation",
      occupancy: { "@type": "QuantitativeValue", maxValue: content.settings.maxGuests },
    },
    aggregateRating:
      platforms.airbnb.reviewCount + platforms.booking.reviewCount > 0
        ? {
            "@type": "AggregateRating",
            // Normalise both platforms to a 5-point scale, weighted by review count.
            ratingValue: (
              (platforms.airbnb.score * platforms.airbnb.reviewCount +
                (platforms.booking.score / 2) * platforms.booking.reviewCount) /
              (platforms.airbnb.reviewCount + platforms.booking.reviewCount)
            ).toFixed(2),
            bestRating: 5,
            reviewCount: platforms.airbnb.reviewCount + platforms.booking.reviewCount,
          }
        : undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Header locale={locale} t={t.nav} localeNames={localeNames} />
      <main>
        <Hero t={t.hero} countLabel={t.reviews.count} media={content.media} platforms={platforms} />
        <WoodDivider id="d1" variant="diagonal" to={C.charcoal} kilim texture={{ className: "cilim-texture", opacity: 0.08 }} />
        <Booking
          t={t.booking}
          locale={locale}
          platforms={platforms}
          maxGuests={content.settings.maxGuests}
          ranges={availability.ranges.map(({ start, end }) => ({ start, end }))}
          syncedAt={availability.syncedAt}
        />
        <WoodDivider id="d7" variant="w" to={C.stoneLight} />
        <Apartment t={t.apartment} media={content.media} maxGuests={content.settings.maxGuests} />
        {/* texture mirrors the section's own texture div, so it starts right under the plank */}
        <WoodDivider id="d2" variant="m" to={C.snow} texture={{ className: "cilim-texture-light", opacity: 0.1 }} />
        <Location t={t.location} contact={content.contact} />
        <WoodDivider id="d3" variant="w" to="var(--sky-top)" />
        <Olympic t={t.olympic} />
        <SkiRun label={t.mountain.race} />
        <Mountain t={t.mountain} locale={locale} apartment={{ lat: content.contact.lat, lng: content.contact.lng }} />
        <WoodDivider id="d5" variant="m" to={C.walnutDark} texture={{ className: "cilim-texture", opacity: 0.16 }} />
        <Coffee t={t.coffee} videoUrl={content.coffee.videoUrl} />
        <WoodDivider id="d6" variant="diagonal" flip to={C.snow} kilim />
        <Social t={t.social} posts={content.social.posts} contact={content.contact} />
        <Reviews t={t.reviews} locale={locale} platforms={platforms} reviews={content.reviews} />
      </main>
      <Contact t={t.contact} footer={t.footer} contact={content.contact} locale={locale} />
    </>
  );
}
