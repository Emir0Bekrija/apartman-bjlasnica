import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getContent } from "@/lib/content";
import { LegalPage, legalMetadata } from "@/components/LegalPage";

export async function generateMetadata({ params }: PageProps<"/[locale]/terms">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return legalMetadata(getDictionary(locale), locale, "terms");
}

export default async function Page({ params }: PageProps<"/[locale]/terms">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { contact } = await getContent();
  return <LegalPage t={getDictionary(locale)} locale={locale} kind="terms" contact={contact} />;
}
