# Apartman Bjelašnica · Winter Park Residence

Website for our apartment on Bjelašnica, built with Next.js 16, Tailwind CSS 4, Supabase and Vercel.
The full plan and progress tracker is in `PLAN.md`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000 → redirects to /en, /bs, /de or /ar
```

Without Supabase the site works with **demo content**: fake reviews, scores and contact details from
`lib/content/defaults.ts`. Replace them in `/admin` before going live.

## Set up Supabase (needed for /admin, booking requests and uploads)

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**: paste `supabase/schema.sql` and run it. This creates the tables and the `media` storage bucket.
3. **Authentication → Users → Add user**: create your admin login (email + password).
   Under **Authentication → Sign In / Providers**, turn off *Allow new users to sign up*.
4. **Project Settings → API Keys**: copy the URL, the publishable key and a secret key.
5. Copy `.env.example` to `.env.local` and fill it in. Put your login email in `ADMIN_EMAILS`.
6. Restart `npm run dev` and open `/admin`.

## Deploy on Vercel

1. Push this repo to GitHub and import it in [vercel.com/new](https://vercel.com/new).
2. Add the same environment variables (Settings → Environment Variables). Set `NEXT_PUBLIC_SITE_URL` to your domain.
3. Deploy.

## What you can edit in /admin

| Tab | What |
|---|---|
| Bookings & calendar | Booking requests (confirm / decline), Airbnb + Booking.com iCal links, your own export link |
| Reviews & scores | Airbnb (/5) and Booking.com (/10) scores, review counts, listing links, featured reviews |
| Photos & videos | Hero drone video, apartment tour, drone video, gallery photos (upload or paste a link) |
| Instagram / TikTok | Links to individual posts or reels, shown as embeds |
| Contact | Email, phone, WhatsApp, address, map link, social profiles |
| Coffee video | The "how to make Bosnian coffee" video (YouTube link or upload) |
| Settings | Maximum number of guests |

## Airbnb and Booking.com sync

- **Their bookings → our calendar.** Paste the iCal *export* links from Airbnb and Booking.com into the admin panel. Booked dates refresh every hour.
- **Our direct bookings → their calendars.** Import `https://YOUR-DOMAIN/api/ical` in both platforms. It contains the requests you confirmed.
- The platforms refresh imported calendars every few hours, so confirm requests manually.

## Optional: email on new booking requests

Create a free account at [resend.com](https://resend.com) and set `RESEND_API_KEY` and `OWNER_EMAIL`
(and `RESEND_FROM` once your domain is verified).

## Project structure

```
app/[locale]/        homepage in 4 languages (en, bs, de, ar)
app/admin/           admin panel + server actions
app/actions/         booking request server action
app/api/ical/        iCal export of confirmed direct bookings
components/sections/ one file per page section
components/          WoodDivider, SkiRun (Medo Tevo scroll mascot), SnowCanvas, MountainMap, …
lib/dictionaries/    translations
lib/content/         editable content: schema, demo defaults, loaders
lib/availability.ts  iCal parsing and merged availability
supabase/schema.sql  database setup
public/mascot/       Medo Tevo artwork (optimised WebP)
```
