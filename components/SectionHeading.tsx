import { Reveal } from "./Reveal";

export function SectionHeading({
  eyebrow,
  title,
  text,
  dark = false,
  center = false,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  dark?: boolean;
  center?: boolean;
}) {
  return (
    <Reveal className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <p className={`mb-3 flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.2em] text-ochre ${center ? "justify-center" : ""}`}>
        <span className="h-px w-8 bg-ochre" />
        {eyebrow}
      </p>
      <h2 className={`font-display text-4xl leading-tight sm:text-5xl ${dark ? "text-snow" : "text-charcoal"}`}>{title}</h2>
      {text && <p className={`mt-5 text-lg leading-relaxed ${dark ? "text-stone/80" : "text-charcoal/75"}`}>{text}</p>}
    </Reveal>
  );
}
