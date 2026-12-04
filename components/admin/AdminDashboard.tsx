"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import type { AdminData, BookingRequest } from "@/lib/content/admin";
import type { ContentKey, GalleryItem, Review, SocialPost } from "@/lib/content/schema";
import { instagramEmbed, tiktokEmbed, youtubeId } from "@/lib/embeds";
import { createUploadUrl, deleteBooking, saveContent, setBookingStatus } from "@/app/admin/actions";
import { getBrowserClient } from "@/lib/supabase/browser";
import { MEDIA_BUCKET } from "@/lib/supabase/env";

const tabs = [
  { key: "bookings", label: "Bookings & calendar" },
  { key: "reviews", label: "Reviews & scores" },
  { key: "media", label: "Photos & videos" },
  { key: "social", label: "Instagram / TikTok" },
  { key: "contact", label: "Contact" },
  { key: "coffee", label: "Coffee video" },
  { key: "settings", label: "Settings" },
] as const;
type Tab = (typeof tabs)[number]["key"];

const uid = () => crypto.randomUUID().slice(0, 12);

/* ---------- small UI helpers ---------- */

const inputCls = "w-full rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-ochre focus:ring-2 focus:ring-ochre/20";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-charcoal">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-charcoal/50">{hint}</span>}
    </label>
  );
}

function Card({ title, demo, children, actions }: { title: string; demo?: boolean; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-3xl bg-snow p-6 shadow-soft sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl">
          {title}
          {demo && <span className="ms-3 rounded-full bg-led/25 px-2.5 py-0.5 align-middle font-sans text-xs font-semibold text-walnut">demo data, not saved yet</span>}
        </h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

function useSaver(key: ContentKey) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const save = (value: unknown) =>
    start(async () => {
      setMsg(null);
      const res = await saveContent(key, value);
      setMsg(res.ok ? { ok: true, text: "Saved. The website is updated." } : { ok: false, text: res.error });
      if (res.ok) router.refresh();
    });
  return { save, pending, msg };
}

function SaveBar({ onSave, pending, msg }: { onSave: () => void; pending: boolean; msg: { ok: boolean; text: string } | null }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-charcoal/10 pt-6">
      <button type="button" onClick={onSave} disabled={pending} className="rounded-full bg-charcoal px-6 py-2.5 font-semibold text-snow transition hover:bg-night disabled:opacity-50">
        {pending ? "Saving…" : "Save"}
      </button>
      {msg && <span className={`text-sm ${msg.ok ? "text-green-700" : "text-cilim"}`}>{msg.text}</span>}
    </div>
  );
}

async function uploadFile(file: File): Promise<string> {
  const res = await createUploadUrl(file.name, file.type);
  if (!res.ok) throw new Error(res.error);
  const { error } = await getBrowserClient().storage.from(MEDIA_BUCKET).uploadToSignedUrl(res.path, res.token, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return res.publicUrl;
}

/** Text input for a URL plus an "Upload" button that fills it in. */
function MediaInput({ label, value, onChange, accept, hint }: { label: string; value: string; onChange: (v: string) => void; accept: string; hint?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Field label={label} hint={hint}>
      <div className="flex gap-2">
        <input className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… or upload a file" />
        <label className={`shrink-0 cursor-pointer rounded-xl bg-ochre px-4 py-2.5 text-sm font-semibold text-night hover:bg-ochre-light ${busy ? "opacity-50" : ""}`}>
          {busy ? "Uploading…" : "Upload"}
          <input
            type="file"
            accept={accept}
            className="hidden"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setErr(null);
              try {
                onChange(await uploadFile(file));
              } catch (x) {
                setErr((x as Error).message);
              } finally {
                setBusy(false);
                e.target.value = "";
              }
            }}
          />
        </label>
      </div>
      {err && <span className="mt-1 block text-xs text-cilim">{err}</span>}
    </Field>
  );
}

/* ---------- tabs ---------- */

function ContactTab({ data }: { data: AdminData }) {
  const [v, setV] = useState(data.content.contact);
  const s = useSaver("contact");
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <Card title="Contact details" demo={!data.saved.includes("contact")}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email"><input className={inputCls} value={v.email} onChange={set("email")} /></Field>
        <Field label="Phone"><input className={inputCls} value={v.phone} onChange={set("phone")} /></Field>
        <Field label="WhatsApp number" hint="International format, e.g. +38761123456"><input className={inputCls} value={v.whatsapp} onChange={set("whatsapp")} /></Field>
        <Field label="Address"><input className={inputCls} value={v.address} onChange={set("address")} /></Field>
        <Field label="Google Maps link" hint="Share → Copy link in Google Maps"><input className={inputCls} value={v.mapUrl} onChange={set("mapUrl")} /></Field>
        <Field label="Map pin: latitude" hint="Google Maps → right-click the building → click the coordinates to copy them (e.g. 43.7165, 18.2867)">
          <input
            className={inputCls}
            inputMode="decimal"
            value={v.lat}
            onChange={(e) => {
              // Accept a pasted "lat, lng" pair in either field.
              const [a, b] = e.target.value.split(",").map((x) => x.trim());
              setV(b !== undefined ? { ...v, lat: Number(a), lng: Number(b) } : { ...v, lat: a as unknown as number });
            }}
          />
        </Field>
        <Field label="Map pin: longitude">
          <input className={inputCls} inputMode="decimal" value={v.lng} onChange={(e) => setV({ ...v, lng: e.target.value as unknown as number })} />
        </Field>
        <Field label="Instagram profile URL"><input className={inputCls} value={v.instagram} onChange={set("instagram")} /></Field>
        <Field label="TikTok profile URL"><input className={inputCls} value={v.tiktok} onChange={set("tiktok")} /></Field>
        <Field label="Facebook page URL (optional)"><input className={inputCls} value={v.facebook} onChange={set("facebook")} /></Field>
      </div>
      <SaveBar onSave={() => s.save(v)} pending={s.pending} msg={s.msg} />
    </Card>
  );
}

function ReviewsTab({ data }: { data: AdminData }) {
  const [p, setP] = useState(data.content.platforms);
  const [reviews, setReviews] = useState<Review[]>(data.content.reviews);
  const sp = useSaver("platforms");
  const sr = useSaver("reviews");

  const update = (i: number, patch: Partial<Review>) => setReviews(reviews.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= reviews.length) return;
    const next = [...reviews];
    [next[i], next[j]] = [next[j], next[i]];
    setReviews(next);
  };

  return (
    <div className="space-y-8">
      <Card title="Scores & listing links" demo={!data.saved.includes("platforms")}>
        <div className="grid gap-8 md:grid-cols-2">
          {(["airbnb", "booking"] as const).map((k) => (
            <div key={k} className="space-y-4 rounded-2xl border border-charcoal/10 p-5">
              <h3 className="font-semibold">{k === "airbnb" ? "Airbnb (score out of 5)" : "Booking.com (score out of 10)"}</h3>
              <Field label="Listing URL"><input className={inputCls} value={p[k].url} onChange={(e) => setP({ ...p, [k]: { ...p[k], url: e.target.value } })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Score">
                  <input className={inputCls} type="number" step="0.01" min={0} max={k === "airbnb" ? 5 : 10} value={p[k].score} onChange={(e) => setP({ ...p, [k]: { ...p[k], score: Number(e.target.value) } })} />
                </Field>
                <Field label="Number of reviews">
                  <input className={inputCls} type="number" min={0} value={p[k].reviewCount} onChange={(e) => setP({ ...p, [k]: { ...p[k], reviewCount: Number(e.target.value) } })} />
                </Field>
              </div>
            </div>
          ))}
        </div>
        <SaveBar onSave={() => sp.save(p)} pending={sp.pending} msg={sp.msg} />
      </Card>

      <Card
        title="Featured reviews"
        demo={!data.saved.includes("reviews")}
        actions={
          <button
            type="button"
            onClick={() => setReviews([{ id: uid(), platform: "airbnb", author: "", country: "", rating: 5, text: "", date: new Date().toISOString().slice(0, 10) }, ...reviews])}
            className="rounded-full bg-ochre px-4 py-2 text-sm font-semibold text-night hover:bg-ochre-light"
          >
            + Add review
          </button>
        }
      >
        <p className="-mt-3 mb-6 text-sm text-charcoal/60">Copy your favourite reviews from Airbnb and Booking.com. They appear on the site in this order.</p>
        <div className="space-y-4">
          {reviews.map((r, i) => (
            <div key={r.id} className="rounded-2xl border border-charcoal/10 p-5">
              <div className="grid gap-3 sm:grid-cols-[8rem_1fr_1fr_6rem_9rem]">
                <Field label="Platform">
                  <select className={inputCls} value={r.platform} onChange={(e) => update(i, { platform: e.target.value as Review["platform"] })}>
                    <option value="airbnb">Airbnb</option>
                    <option value="booking">Booking.com</option>
                  </select>
                </Field>
                <Field label="Guest name"><input className={inputCls} value={r.author} onChange={(e) => update(i, { author: e.target.value })} /></Field>
                <Field label="Country / city"><input className={inputCls} value={r.country} onChange={(e) => update(i, { country: e.target.value })} /></Field>
                <Field label={r.platform === "airbnb" ? "Rating /5" : "Rating /10"}>
                  <input className={inputCls} type="number" step="0.1" min={0} max={r.platform === "airbnb" ? 5 : 10} value={r.rating} onChange={(e) => update(i, { rating: Number(e.target.value) })} />
                </Field>
                <Field label="Date"><input className={inputCls} type="date" value={r.date} onChange={(e) => update(i, { date: e.target.value })} /></Field>
              </div>
              <div className="mt-3">
                <Field label="Review text"><textarea className={inputCls} rows={3} value={r.text} onChange={(e) => update(i, { text: e.target.value })} /></Field>
              </div>
              <div className="mt-3 flex gap-2 text-sm">
                <button type="button" onClick={() => move(i, -1)} className="rounded-full border px-3 py-1 hover:bg-stone">↑</button>
                <button type="button" onClick={() => move(i, 1)} className="rounded-full border px-3 py-1 hover:bg-stone">↓</button>
                <button type="button" onClick={() => setReviews(reviews.filter((_, j) => j !== i))} className="ms-auto rounded-full px-3 py-1 text-cilim hover:bg-cilim/10">Delete</button>
              </div>
            </div>
          ))}
        </div>
        <SaveBar onSave={() => sr.save(reviews)} pending={sr.pending} msg={sr.msg} />
      </Card>
    </div>
  );
}

function MediaTab({ data }: { data: AdminData }) {
  const [m, setM] = useState(data.content.media);
  const s = useSaver("media");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const setGallery = (gallery: GalleryItem[]) => setM({ ...m, gallery });

  return (
    <Card title="Photos & videos" demo={!data.saved.includes("media")}>
      <div className="grid gap-5">
        <MediaInput label="Hero video (drone shot, shown at the top)" hint="MP4 upload or a YouTube link. Keep it short (10–30 s) and muted." accept="video/mp4,video/webm,video/quicktime" value={m.heroVideo} onChange={(v) => setM({ ...m, heroVideo: v })} />
        <MediaInput label="Hero video poster image (optional)" accept="image/*" value={m.heroPoster} onChange={(v) => setM({ ...m, heroPoster: v })} />
        <MediaInput label="Apartment tour video" hint="YouTube link or MP4 upload" accept="video/mp4,video/webm,video/quicktime" value={m.apartmentVideo} onChange={(v) => setM({ ...m, apartmentVideo: v })} />
        <MediaInput label="Drone video (from above)" hint="YouTube link or MP4 upload" accept="video/mp4,video/webm,video/quicktime" value={m.droneVideo} onChange={(v) => setM({ ...m, droneVideo: v })} />
      </div>

      <div className="mt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">Apartment gallery ({m.gallery.length})</h3>
          <label className={`cursor-pointer rounded-full bg-ochre px-4 py-2 text-sm font-semibold text-night hover:bg-ochre-light ${busy ? "opacity-50" : ""}`}>
            {busy ? "Uploading…" : "+ Upload photos"}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={busy}
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? []);
                if (!files.length) return;
                setBusy(true);
                setErr(null);
                const added: GalleryItem[] = [];
                try {
                  for (const f of files) added.push({ id: uid(), src: await uploadFile(f), alt: "" });
                } catch (x) {
                  setErr((x as Error).message);
                } finally {
                  setGallery([...m.gallery, ...added]);
                  setBusy(false);
                  e.target.value = "";
                }
              }}
            />
          </label>
        </div>
        {err && <p className="mb-3 text-sm text-cilim">{err}</p>}
        <p className="mb-4 text-xs text-charcoal/50">Tip: use landscape photos around 2000 px wide. The first photo is shown large. Add a short description to each one (helps Google).</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {m.gallery.map((g, i) => (
            <div key={g.id} className="overflow-hidden rounded-2xl border border-charcoal/10 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.src} alt={g.alt} className="aspect-[4/3] w-full object-cover" />
              <div className="space-y-2 p-3">
                <input className={inputCls} placeholder="Description, e.g. Living room with fireplace" value={g.alt} onChange={(e) => setGallery(m.gallery.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} />
                <div className="flex gap-2 text-sm">
                  <button type="button" disabled={i === 0} onClick={() => { const n = [...m.gallery]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setGallery(n); }} className="rounded-full border px-3 py-1 disabled:opacity-30">←</button>
                  <button type="button" disabled={i === m.gallery.length - 1} onClick={() => { const n = [...m.gallery]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; setGallery(n); }} className="rounded-full border px-3 py-1 disabled:opacity-30">→</button>
                  <button type="button" onClick={() => setGallery(m.gallery.filter((_, j) => j !== i))} className="ms-auto rounded-full px-3 py-1 text-cilim hover:bg-cilim/10">Remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <SaveBar onSave={() => s.save(m)} pending={s.pending} msg={s.msg} />
    </Card>
  );
}

function SocialTab({ data }: { data: AdminData }) {
  const [posts, setPosts] = useState<SocialPost[]>(data.content.social.posts);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const s = useSaver("social");

  function add() {
    const u = url.trim();
    const platform = u.includes("tiktok.com") ? "tiktok" : u.includes("instagram.com") ? "instagram" : null;
    const ok = platform === "tiktok" ? tiktokEmbed(u) : platform === "instagram" ? instagramEmbed(u) : null;
    if (!platform || !ok) {
      setErr("Paste a link to a single post: instagram.com/p/…, instagram.com/reel/… or tiktok.com/@user/video/…");
      return;
    }
    setErr(null);
    setPosts([...posts, { id: uid(), platform, url: u }]);
    setUrl("");
  }

  return (
    <Card title="Instagram & TikTok posts" demo={!data.saved.includes("social")}>
      <p className="-mt-3 mb-5 text-sm text-charcoal/60">Paste the link of a post or reel (Share → Copy link). Posts must be public.</p>
      <div className="flex gap-2">
        <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="https://www.instagram.com/reel/…" />
        <button type="button" onClick={add} className="shrink-0 rounded-xl bg-ochre px-4 py-2.5 text-sm font-semibold text-night hover:bg-ochre-light">Add</button>
      </div>
      {err && <p className="mt-2 text-sm text-cilim">{err}</p>}
      <ul className="mt-6 divide-y divide-charcoal/10">
        {posts.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3 py-3 text-sm">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.platform === "instagram" ? "bg-pink-100 text-pink-800" : "bg-night text-snow"}`}>{p.platform}</span>
            <a href={p.url} target="_blank" rel="noopener noreferrer" className="truncate text-walnut underline">{p.url}</a>
            <span className="ms-auto flex shrink-0 gap-1">
              <button type="button" disabled={i === 0} onClick={() => { const n = [...posts]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setPosts(n); }} className="rounded-full border px-2.5 py-0.5 disabled:opacity-30">↑</button>
              <button type="button" onClick={() => setPosts(posts.filter((_, j) => j !== i))} className="rounded-full px-2.5 py-0.5 text-cilim hover:bg-cilim/10">Remove</button>
            </span>
          </li>
        ))}
        {posts.length === 0 && <li className="py-3 text-sm text-charcoal/50">No posts yet. The site shows a &quot;coming soon&quot; placeholder.</li>}
      </ul>
      <SaveBar onSave={() => s.save({ posts })} pending={s.pending} msg={s.msg} />
    </Card>
  );
}

function CoffeeTab({ data }: { data: AdminData }) {
  const [v, setV] = useState(data.content.coffee);
  const s = useSaver("coffee");
  const id = youtubeId(v.videoUrl);
  return (
    <Card title="Bosnian coffee video" demo={!data.saved.includes("coffee")}>
      <MediaInput label="YouTube link or uploaded video" accept="video/mp4,video/webm,video/quicktime" value={v.videoUrl} onChange={(x) => setV({ videoUrl: x })} />
      {id && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="mt-4 w-72 rounded-xl" />
      )}
      <SaveBar onSave={() => s.save(v)} pending={s.pending} msg={s.msg} />
    </Card>
  );
}

function SettingsTab({ data }: { data: AdminData }) {
  const [v, setV] = useState(data.content.settings);
  const s = useSaver("settings");
  return (
    <Card title="Settings" demo={!data.saved.includes("settings")}>
      <div className="max-w-xs">
        <Field label="Maximum guests" hint="Used in the booking form and on the page.">
          <input className={inputCls} type="number" min={1} max={20} value={v.maxGuests} onChange={(e) => setV({ maxGuests: Number(e.target.value) })} />
        </Field>
      </div>
      <SaveBar onSave={() => s.save(v)} pending={s.pending} msg={s.msg} />
    </Card>
  );
}

function BookingsTab({ data, icalExportUrl }: { data: AdminData; icalExportUrl: string }) {
  const router = useRouter();
  const [ical, setIcal] = useState(data.content.ical);
  const s = useSaver("ical");
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      setErr(r.ok ? null : (r.error ?? "Failed"));
      router.refresh();
    });

  const badge: Record<BookingRequest["status"], string> = {
    pending: "bg-led/30 text-walnut",
    confirmed: "bg-green-100 text-green-800",
    declined: "bg-charcoal/10 text-charcoal/60",
  };

  return (
    <div className="space-y-8">
      <Card title="Booking requests">
        {err && <p className="mb-4 text-sm text-cilim">{err}</p>}
        {data.bookings.length === 0 ? (
          <p className="text-sm text-charcoal/60">No requests yet. When a guest sends one from the website it appears here (and in your email if Resend is set up).</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-start text-xs uppercase text-charcoal/50">
                <tr>
                  <th className="py-2 text-start">Dates</th>
                  <th className="text-start">Guest</th>
                  <th className="text-start">Message</th>
                  <th className="text-start">Status</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {data.bookings.map((b) => (
                  <tr key={b.id} className="align-top">
                    <td className="whitespace-nowrap py-3 pe-4 font-medium">{b.check_in} → {b.check_out}<div className="text-xs text-charcoal/50">{b.guests} guests</div></td>
                    <td className="pe-4">
                      {b.name}
                      <div className="text-xs"><a className="text-walnut underline" href={`mailto:${b.email}`}>{b.email}</a></div>
                      {b.phone && <div className="text-xs text-charcoal/60">{b.phone}</div>}
                    </td>
                    <td className="max-w-xs pe-4 text-charcoal/70">{b.message}</td>
                    <td className="pe-4"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge[b.status]}`}>{b.status}</span></td>
                    <td className="whitespace-nowrap text-end">
                      {b.status !== "confirmed" && <button disabled={pending} onClick={() => act(() => setBookingStatus(b.id, "confirmed"))} className="me-1 rounded-full bg-green-700 px-3 py-1 text-xs font-semibold text-white">Confirm</button>}
                      {b.status !== "declined" && <button disabled={pending} onClick={() => act(() => setBookingStatus(b.id, "declined"))} className="me-1 rounded-full border px-3 py-1 text-xs">Decline</button>}
                      <button disabled={pending} onClick={() => act(() => deleteBooking(b.id))} className="rounded-full px-2 py-1 text-xs text-cilim">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-xs text-charcoal/50">Confirmed requests block the dates on the website and in the calendar feed below. Remember to reply to the guest by email.</p>
      </Card>

      <Card title="Calendar sync (iCal)" demo={!data.saved.includes("ical")}>
        <ol className="mb-6 list-decimal space-y-1 ps-5 text-sm text-charcoal/70">
          <li><b>Airbnb:</b> Listing → Calendar → Availability → Connect calendars → <i>Export calendar</i>. Copy the link.</li>
          <li><b>Booking.com:</b> Extranet → Rates &amp; Availability → Sync calendars → <i>Export calendar</i>. Copy the link.</li>
          <li>Paste both links below and save. Booked dates on the website refresh every hour.</li>
        </ol>
        <div className="grid gap-5">
          <Field label="Airbnb iCal export link"><input className={inputCls} value={ical.airbnb} onChange={(e) => setIcal({ ...ical, airbnb: e.target.value })} placeholder="https://www.airbnb.com/calendar/ical/….ics?s=…" /></Field>
          <Field label="Booking.com iCal export link"><input className={inputCls} value={ical.booking} onChange={(e) => setIcal({ ...ical, booking: e.target.value })} placeholder="https://admin.booking.com/hotel/hoteladmin/ical.html?t=…" /></Field>
        </div>
        <SaveBar onSave={() => s.save(ical)} pending={s.pending} msg={s.msg} />

        <div className="mt-8 rounded-2xl bg-stone-light p-5 text-sm">
          <p className="font-semibold">Block your direct bookings on Airbnb and Booking.com</p>
          <p className="mt-1 text-charcoal/70">Import this link in both platforms (Airbnb: <i>Import calendar</i>, Booking.com: <i>Import calendar</i>):</p>
          <div className="mt-3 flex gap-2">
            <input readOnly value={icalExportUrl} className={inputCls} onFocus={(e) => e.target.select()} />
            <button type="button" onClick={() => navigator.clipboard.writeText(icalExportUrl)} className="shrink-0 rounded-xl bg-charcoal px-4 text-sm font-semibold text-snow">Copy</button>
          </div>
          <p className="mt-2 text-xs text-charcoal/50">The platforms refresh imported calendars every few hours, so confirm direct requests only after checking the dates are still free.</p>
        </div>
      </Card>
    </div>
  );
}

/* ---------- dashboard ---------- */

export function AdminDashboard({ data, icalExportUrl }: { data: AdminData; icalExportUrl: string }) {
  const [tab, setTab] = useState<Tab>("bookings");
  const pendingCount = data.bookings.filter((b) => b.status === "pending").length;

  return (
    <div>
      {data.dbError && (
        <div className="mb-6 rounded-2xl border border-cilim/30 bg-cilim/10 p-4 text-sm text-cilim">
          Database problem: {data.dbError} Did you run <code>supabase/schema.sql</code>? See README.md.
        </div>
      )}
      <nav className="mb-8 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${tab === t.key ? "bg-charcoal text-snow" : "bg-snow text-charcoal hover:bg-stone"}`}
          >
            {t.label}
            {t.key === "bookings" && pendingCount > 0 && <span className="ms-2 rounded-full bg-cilim px-2 py-0.5 text-xs text-snow">{pendingCount}</span>}
          </button>
        ))}
      </nav>
      {tab === "bookings" && <BookingsTab data={data} icalExportUrl={icalExportUrl} />}
      {tab === "reviews" && <ReviewsTab data={data} />}
      {tab === "media" && <MediaTab data={data} />}
      {tab === "social" && <SocialTab data={data} />}
      {tab === "contact" && <ContactTab data={data} />}
      {tab === "coffee" && <CoffeeTab data={data} />}
      {tab === "settings" && <SettingsTab data={data} />}
    </div>
  );
}
