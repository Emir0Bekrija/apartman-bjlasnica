import { z } from "zod";

/**
 * Everything the owner can edit in /admin lives here.
 * Each top-level key is stored as one row in the `site_content` table (key → jsonb).
 */

const url = z.string().trim().max(2000);

export const contactSchema = z.object({
  email: z.string().trim().max(200),
  phone: z.string().trim().max(60),
  whatsapp: z.string().trim().max(60),
  address: z.string().trim().max(300),
  mapUrl: url,
  /** Map pin. Defaults to Babin Do, Bjelašnica (approximate). */
  lat: z.coerce.number().min(-90).max(90).default(43.7165),
  lng: z.coerce.number().min(-180).max(180).default(18.2867),
  instagram: url,
  tiktok: url,
  facebook: url,
});

const platformInfo = z.object({
  url,
  score: z.coerce.number().min(0).max(10),
  reviewCount: z.coerce.number().int().min(0).max(100000),
});

export const platformsSchema = z.object({
  airbnb: platformInfo,
  booking: platformInfo,
});

export const reviewSchema = z.object({
  id: z.string().min(1).max(64),
  platform: z.enum(["airbnb", "booking"]),
  author: z.string().trim().min(1).max(80),
  country: z.string().trim().max(60),
  rating: z.coerce.number().min(0).max(10),
  text: z.string().trim().min(1).max(2000),
  date: z.string().trim().max(20),
});
export const reviewsSchema = z.array(reviewSchema).max(100);

export const coffeeSchema = z.object({
  videoUrl: url,
});

export const socialPostSchema = z.object({
  id: z.string().min(1).max(64),
  platform: z.enum(["instagram", "tiktok"]),
  url,
});
export const socialSchema = z.object({
  posts: z.array(socialPostSchema).max(24),
});

export const galleryItemSchema = z.object({
  id: z.string().min(1).max(64),
  src: url,
  alt: z.string().trim().max(200),
});
export const mediaSchema = z.object({
  heroVideo: url,
  heroPoster: url,
  apartmentVideo: url,
  droneVideo: url,
  gallery: z.array(galleryItemSchema).max(60),
});

export const settingsSchema = z.object({
  maxGuests: z.coerce.number().int().min(1).max(20),
});

/** Private: never sent to the browser. */
export const icalSchema = z.object({
  airbnb: url,
  booking: url,
});

export const contentSchemas = {
  contact: contactSchema,
  platforms: platformsSchema,
  reviews: reviewsSchema,
  coffee: coffeeSchema,
  social: socialSchema,
  media: mediaSchema,
  settings: settingsSchema,
  ical: icalSchema,
} as const;

export type ContentKey = keyof typeof contentSchemas;
export const publicContentKeys = [
  "contact",
  "platforms",
  "reviews",
  "coffee",
  "social",
  "media",
  "settings",
] as const satisfies readonly ContentKey[];

export type Contact = z.infer<typeof contactSchema>;
export type Platforms = z.infer<typeof platformsSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type Coffee = z.infer<typeof coffeeSchema>;
export type Social = z.infer<typeof socialSchema>;
export type SocialPost = z.infer<typeof socialPostSchema>;
export type Media = z.infer<typeof mediaSchema>;
export type GalleryItem = z.infer<typeof galleryItemSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type Ical = z.infer<typeof icalSchema>;

export type SiteContent = {
  contact: Contact;
  platforms: Platforms;
  reviews: Review[];
  coffee: Coffee;
  social: Social;
  media: Media;
  settings: Settings;
};
