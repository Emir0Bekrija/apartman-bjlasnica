"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import type { Dictionary, Locale } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import { submitBookingRequest } from "@/app/actions/booking";
import { KilimPatternDef } from "./KilimPattern";
import { GuestSelect } from "./GuestSelect";

type Range = { start: string; end: string };

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
function todayIso() {
  const d = new Date();
  return iso(d.getFullYear(), d.getMonth(), d.getDate());
}
const noopSubscribe = () => () => {};
function nightsBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/**
 * One row of the real ćilim runner (KilimPattern), cut to a square calendar cell.
 * Alternate days show the medallion or the "kuka" hook, so a week of the stay reads as one runner.
 */
function KilimCell({ odd }: { odd: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 28 28" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      <rect x={odd ? -34 : -2} width="96" height="28" fill="url(#cal-kilim)" />
    </svg>
  );
}

/** Puts a link in place of "{link}" in a dictionary sentence. */
function withLink(template: string, link: React.ReactNode) {
  const [before, after = ""] = template.split("{link}");
  return (
    <>
      {before}
      {link}
      {after}
    </>
  );
}

export function BookingWidget({
  t,
  locale,
  ranges,
  maxGuests,
}: {
  t: Dictionary["booking"];
  locale: Locale;
  ranges: Range[];
  maxGuests: number;
}) {
  // Read "today" only in the browser, so prerendering stays deterministic.
  const today = useSyncExternalStore(noopSubscribe, todayIso, () => null);
  const [offset, setOffset] = useState(0);
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [guests, setGuests] = useState(Math.min(2, maxGuests));
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error" | "overlap">("idle");
  const [pending, startTransition] = useTransition();

  // Month and weekday names come from the dictionary (not Intl), so server and browser always agree.
  const weekdays = t.weekdays;
  const dayLabel = (d: string) => {
    const [, m, day] = d.split("-").map(Number);
    return `${day}. ${t.months[m - 1]}`;
  };

  /** A night is booked if it falls in [start, end). */
  const isBooked = (d: string) => ranges.some((r) => d >= r.start && d < r.end);
  const rangeHasBooked = (a: string, b: string) => ranges.some((r) => a < r.end && r.start < b);

  const [ty, tm] = (today ?? "2000-01-01").split("-").map(Number);
  const months = [0, 1].map((i) => {
    const d = new Date(Date.UTC(ty, tm - 1 + offset + i, 1));
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  });

  function pick(d: string) {
    setStatus("idle");
    if (!checkIn || checkOut || d <= checkIn) {
      if (isBooked(d)) return;
      setCheckIn(d);
      setCheckOut(null);
      return;
    }
    if (rangeHasBooked(checkIn, d)) {
      setStatus("overlap");
      return;
    }
    setCheckOut(d);
  }

  const endPreview = checkOut ?? (checkIn && hover && hover > checkIn ? hover : null);
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!checkIn || !checkOut) return;
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await submitBookingRequest({
        checkIn,
        checkOut,
        guests,
        name: fd.get("name"),
        email: fd.get("email"),
        phone: fd.get("phone"),
        message: fd.get("message"),
        website: fd.get("website"),
        acceptPrivacy,
        acceptTerms,
        locale,
      });
      if (res.ok) {
        setStatus("success");
        setCheckIn(null);
        setCheckOut(null);
        setGuests(Math.min(2, maxGuests));
        setAcceptPrivacy(false);
        setAcceptTerms(false);
        (e.target as HTMLFormElement).reset();
      } else setStatus(res.error === "overlap" ? "overlap" : "error");
    });
  }

  const card = "rounded-3xl border border-white/15 bg-white/5 p-5 sm:p-7";
  const link = "font-semibold text-ochre-light underline decoration-ochre/50 underline-offset-2 transition hover:text-led";
  const checkbox =
    "peer grid h-5 w-5 shrink-0 cursor-pointer appearance-none place-content-center rounded-md border border-white/25 bg-white/5 transition checked:border-ochre checked:bg-ochre focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-led";
  const input =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-snow placeholder:text-stone/40 outline-none transition focus:border-led focus:bg-white/10";

  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      {/* the real ćilim tile, shared by every day of the selected stay */}
      <svg aria-hidden width="0" height="0" className="absolute">
        <defs>
          <KilimPatternDef id="cal-kilim" />
        </defs>
      </svg>

      {/* Calendar */}
      <div className={card}>
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setOffset((o) => Math.max(0, o - 1))}
            disabled={offset === 0}
            aria-label={t.prevMonth}
            className="rounded-full p-2 text-stone transition hover:bg-white/10 disabled:opacity-30 rtl:rotate-180"
          >
            ‹
          </button>
          <div className="flex gap-4 text-xs text-stone/70">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-white/15" />{t.legendFree}</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-cilim/70" />{t.legendBooked}</span>
            <span className="flex items-center gap-1.5"><span className="relative h-3 w-3 overflow-hidden rounded"><KilimCell odd={false} /></span>{t.legendSelected}</span>
          </div>
          <button
            type="button"
            onClick={() => setOffset((o) => Math.min(18, o + 1))}
            aria-label={t.nextMonth}
            className="rounded-full p-2 text-stone transition hover:bg-white/10 rtl:rotate-180"
          >
            ›
          </button>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {months.map(({ y, m }, mi) => {
            const first = new Date(Date.UTC(y, m, 1));
            const lead = (first.getUTCDay() + 6) % 7; // Monday-first
            const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
            return (
              <div key={`${y}-${m}`} className={mi === 1 ? "hidden md:block" : ""}>
                <p className="mb-3 text-center font-display text-lg capitalize text-snow">{today ? `${t.months[m]} ${y}` : " "}</p>
                <div className="grid grid-cols-7 gap-1 text-center text-[0.7rem] uppercase text-stone/50">
                  {weekdays.map((w) => (
                    <span key={w} className="py-1">{w}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: lead }, (_, i) => (
                    <span key={`l${i}`} />
                  ))}
                  {Array.from({ length: days }, (_, i) => {
                    const d = iso(y, m, i + 1);
                    const past = !today || d < today;
                    const booked = isBooked(d);
                    const selected =
                      (checkIn && d === checkIn) || (checkIn && endPreview && d > checkIn && d <= endPreview);
                    const isEdge = d === checkIn || d === checkOut || (!checkOut && d === endPreview);
                    // nights in between check-in and check-out get the real ćilim
                    const inStay = Boolean(selected) && !isEdge;
                    // a booked night can still be a check-out day
                    const disabled = past || (booked && !(checkIn && !checkOut && d > checkIn));
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={disabled}
                        onClick={() => pick(d)}
                        onMouseEnter={() => setHover(d)}
                        className={`relative aspect-square overflow-hidden rounded-lg text-sm transition ${
                          isEdge
                            ? "bg-ochre font-bold text-night shadow-led"
                            : inStay
                              ? "font-semibold text-snow"
                              : booked
                                ? "cursor-not-allowed bg-cilim/60 text-snow/60 line-through"
                                : past
                                  ? "text-stone/20"
                                  : "bg-white/10 text-snow hover:bg-led/40"
                        }`}
                        aria-label={d}
                        aria-pressed={Boolean(selected)}
                      >
                        {inStay && (
                          <span className={checkOut ? "" : "opacity-60"}>
                            <KilimCell odd={i % 2 === 1} />
                          </span>
                        )}
                        <span className={inStay ? "relative rounded bg-night/75 px-1 leading-5" : undefined}>{today ? i + 1 : ""}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Request form */}
      <form onSubmit={onSubmit} className={card}>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/5 p-4">
            <p className="text-xs uppercase tracking-wider text-stone/50">{t.checkIn}</p>
            <p className="mt-1 font-display text-xl text-snow">{checkIn ? dayLabel(checkIn) : "—"}</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-4">
            <p className="text-xs uppercase tracking-wider text-stone/50">{t.checkOut}</p>
            <p className="mt-1 font-display text-xl text-snow">{checkOut ? dayLabel(checkOut) : "—"}</p>
          </div>
        </div>
        <p className="mt-3 min-h-6 text-sm text-stone/70">
          {nights > 0 ? (
            <>
              <span className="font-semibold text-ochre-light">{fmt(t.nights, { n: nights })}</span>
              <button type="button" onClick={() => (setCheckIn(null), setCheckOut(null))} className="ms-3 underline hover:text-led">
                {t.clear}
              </button>
            </>
          ) : (
            t.selectHint
          )}
        </p>

        <div className="mt-4 grid gap-3">
          <GuestSelect name="guests" label={t.guests} value={guests} onChange={setGuests} max={maxGuests} />
          <input name="name" required minLength={2} maxLength={100} placeholder={t.name} aria-label={t.name} autoComplete="name" className={input} />
          <input name="email" type="email" required maxLength={200} placeholder={t.email} aria-label={t.email} autoComplete="email" className={input} />
          <input name="phone" type="tel" maxLength={40} placeholder={t.phone} aria-label={t.phone} autoComplete="tel" className={input} />
          <textarea name="message" rows={3} maxLength={2000} placeholder={t.message} aria-label={t.message} className={input} />
          {/* honeypot for bots */}
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

          {/* consent: required before a request can be sent (also checked on the server) */}
          <div className="mt-1 grid gap-3 rounded-2xl border border-white/10 bg-night/30 p-4 text-sm text-stone/80">
            {(
              [
                [acceptPrivacy, setAcceptPrivacy, t.acceptPrivacy, t.privacyLink, "privacy"],
                [acceptTerms, setAcceptTerms, t.acceptTerms, t.termsLink, "terms"],
              ] as const
            ).map(([checked, set, sentence, label, page]) => (
              <label key={page} className="flex cursor-pointer items-start gap-3">
                <span className="relative mt-0.5 grid">
                  <input type="checkbox" name={page} required checked={checked} onChange={(e) => set(e.target.checked)} className={checkbox} />
                  <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden className="pointer-events-none absolute inset-0 m-auto text-night opacity-0 peer-checked:opacity-100">
                    <path d="M2.5 7.5 5.5 10.5 11.5 3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span>
                  {withLink(
                    sentence,
                    <a href={`/${locale}/${page}`} target="_blank" rel="noopener" className={link}>
                      {label}
                    </a>,
                  )}
                </span>
              </label>
            ))}
          </div>

          <button
            type="submit"
            disabled={!checkIn || !checkOut || !acceptPrivacy || !acceptTerms || pending}
            className="mt-1 rounded-full bg-cilim px-6 py-3.5 font-semibold text-snow shadow-led transition hover:bg-cilim-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pending ? t.sending : t.submit}
          </button>
          <p role="status" aria-live="polite" className="min-h-6 text-sm">
            {status === "success" && <span className="text-green-300">{t.success}</span>}
            {status === "error" && <span className="text-red-300">{t.error}</span>}
            {status === "overlap" && <span className="text-red-300">{t.overlap}</span>}
          </p>
        </div>
      </form>
    </div>
  );
}
