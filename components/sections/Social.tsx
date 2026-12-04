import type { Dictionary } from "@/lib/i18n";
import type { Contact, SocialPost } from "@/lib/content/schema";
import { instagramEmbed, tiktokEmbed } from "@/lib/embeds";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";
import { InstagramIcon, TiktokIcon } from "@/components/Icons";

export function Social({ t, posts, contact }: { t: Dictionary["social"]; posts: SocialPost[]; contact: Contact }) {
  const embeds = posts
    .map((p) => ({ ...p, src: p.platform === "instagram" ? instagramEmbed(p.url) : tiktokEmbed(p.url) }))
    .filter((p): p is SocialPost & { src: string } => Boolean(p.src));

  const links = [
    { href: contact.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: contact.tiktok, label: "TikTok", Icon: TiktokIcon },
  ].filter((l) => l.href);

  return (
    <section id="social" className="bg-snow py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow={t.eyebrow} title={t.title} text={t.text} />
          <Reveal className="flex gap-3">
            {links.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-charcoal px-5 py-2.5 text-sm font-semibold text-snow transition hover:text-led"
              >
                <Icon width={18} height={18} /> {label}
              </a>
            ))}
          </Reveal>
        </div>

        {embeds.length === 0 ? (
          <Reveal className="mt-10">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="relative flex aspect-[9/14] items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-stone to-stone-light">
                  <div className="cilim-texture absolute inset-0 opacity-20" />
                  {i % 2 ? <TiktokIcon className="relative h-10 w-10 text-walnut/50" /> : <InstagramIcon className="relative h-10 w-10 text-walnut/50" />}
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-sm text-charcoal/60">{t.empty}</p>
          </Reveal>
        ) : (
          <div className="mt-10 flex snap-x gap-5 overflow-x-auto pb-4">
            {embeds.map((p) => (
              <div key={p.id} className="w-[min(85vw,340px)] shrink-0 snap-start overflow-hidden rounded-3xl bg-white shadow-soft">
                <iframe
                  src={p.src}
                  title={`${p.platform} post`}
                  loading="lazy"
                  className="h-[600px] w-full border-0"
                  allow="encrypted-media; picture-in-picture; clipboard-write"
                  allowFullScreen
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
