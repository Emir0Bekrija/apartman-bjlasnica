import Image from "next/image";
import type { Dictionary, Locale } from "@/lib/i18n";
import type { Contact as ContactInfo } from "@/lib/content/schema";
import { ChatIcon, FacebookIcon, InstagramIcon, MailIcon, PhoneIcon, PinIcon, TiktokIcon } from "@/components/Icons";

export function Contact({
  t,
  footer,
  contact,
  locale,
}: {
  t: Dictionary["contact"];
  footer: Dictionary["footer"];
  contact: ContactInfo;
  locale: Locale;
}) {
  const wa = contact.whatsapp.replace(/[^\d]/g, "");
  const items = [
    contact.phone && { Icon: PhoneIcon, label: t.phone, value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
    contact.email && { Icon: MailIcon, label: t.email, value: contact.email, href: `mailto:${contact.email}` },
    wa && { Icon: ChatIcon, label: t.whatsapp, value: contact.whatsapp, href: `https://wa.me/${wa}` },
    contact.address && { Icon: PinIcon, label: t.address, value: contact.address, href: contact.mapUrl || undefined },
  ].filter(Boolean) as { Icon: typeof PhoneIcon; label: string; value: string; href?: string }[];

  const socials = [
    { href: contact.instagram, Icon: InstagramIcon, label: "Instagram" },
    { href: contact.tiktok, Icon: TiktokIcon, label: "TikTok" },
    { href: contact.facebook, Icon: FacebookIcon, label: "Facebook" },
  ].filter((s) => s.href);

  return (
    <footer id="contact" className="relative isolate overflow-hidden bg-night text-snow">
      <div className="led-line opacity-70" />
      <div className="cilim-texture absolute inset-0 -z-10 opacity-[0.04]" />
      <div className="mx-auto max-w-7xl px-5 py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-ochre">{t.eyebrow}</p>
            <h2 className="font-display text-4xl sm:text-5xl">{t.title}</h2>
            <p className="mt-4 max-w-md text-lg text-stone/70">{t.text}</p>
            <div className="mt-8 flex gap-3">
              {socials.map(({ href, Icon, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="rounded-full border border-white/15 p-3 text-stone transition hover:border-led hover:text-led">
                  <Icon width={20} height={20} />
                </a>
              ))}
            </div>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {items.map(({ Icon, label, value, href }) => (
              <li key={label}>
                <a
                  href={href}
                  target={href?.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="flex h-full gap-4 rounded-3xl border border-white/10 bg-white/5 p-5 transition hover:border-led/60"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ochre/15 text-led">
                    <Icon width={22} height={22} />
                  </span>
                  <span>
                    <span className="block text-xs uppercase tracking-wider text-stone/50">{label}</span>
                    <span className="mt-1 block break-words text-snow" dir="auto">{value}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm text-stone/50">
          <span className="flex items-center gap-3">
            <Image src="/mascot/medo-small.webp" alt="" width={28} height={30} />© Apartman Bjelašnica · {footer.rights}
          </span>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href={`/${locale}/privacy`} className="transition hover:text-led">
              {footer.privacy}
            </a>
            <a href={`/${locale}/terms`} className="transition hover:text-led">
              {footer.terms}
            </a>
            <span>{footer.made}</span>
          </nav>
        </div>
      </div>
    </footer>
  );
}
