import type { Ical, SiteContent } from "./schema";

/**
 * DEMO CONTENT: shown until real values are saved in /admin.
 * The reviews, scores and contact details below are placeholders.
 * Replace them before the site goes public.
 */
export const defaultContent: SiteContent = {
  contact: {
    email: "info@example.com",
    phone: "+387 61 000 000",
    whatsapp: "+38761000000",
    address: "Winter Park Residence, Babin Do 98, 71220 Bjelašnica, Bosnia and Herzegovina",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Winter+Park+Residence+Bjela%C5%A1nica",
    // Approximate (Babin Do). Set the exact pin in /admin → Contact.
    lat: 43.7165,
    lng: 18.2867,
    instagram: "https://www.instagram.com/",
    tiktok: "https://www.tiktok.com/",
    facebook: "",
  },
  platforms: {
    airbnb: { url: "https://www.airbnb.com/", score: 4.95, reviewCount: 38 },
    booking: { url: "https://www.booking.com/", score: 9.6, reviewCount: 52 },
  },
  reviews: [
    {
      id: "demo-1",
      platform: "airbnb",
      author: "Amina",
      country: "Sarajevo, BiH",
      rating: 5,
      text: "The cosiest place we've stayed on Bjelašnica. The fireplace and the LED lights in the evening are magical, and the slopes are right there.",
      date: "2026-02-14",
    },
    {
      id: "demo-2",
      platform: "booking",
      author: "Lukas",
      country: "Germany",
      rating: 10,
      text: "Modern, spotless and so warm. Loved the traditional touches. We even learned to make Bosnian coffee!",
      date: "2026-01-22",
    },
    {
      id: "demo-3",
      platform: "airbnb",
      author: "Sara & Omar",
      country: "United Arab Emirates",
      rating: 5,
      text: "Our first time seeing snow and it was perfect. The hosts were very helpful and the view from the building is beautiful.",
      date: "2026-01-05",
    },
    {
      id: "demo-4",
      platform: "booking",
      author: "Marko",
      country: "Croatia",
      rating: 9.6,
      text: "Great location for skiing, comfortable sofa bed for the kids, and a well-equipped kitchen. Would come back.",
      date: "2025-12-29",
    },
    {
      id: "demo-5",
      platform: "airbnb",
      author: "Emily",
      country: "United Kingdom",
      rating: 5,
      text: "A beautiful mix of old and new. The carpets, the warm colours and the modern finishes: it all feels like home.",
      date: "2025-12-18",
    },
    {
      id: "demo-6",
      platform: "booking",
      author: "Hamza",
      country: "Türkiye",
      rating: 9.8,
      text: "Quiet, clean and very comfortable. Check-in was easy and parking was right in front of the building.",
      date: "2025-12-02",
    },
  ],
  coffee: {
    videoUrl: "https://www.youtube.com/watch?v=hO1ve7JZWJ4",
  },
  social: {
    posts: [],
  },
  media: {
    heroVideo: "",
    heroPoster: "",
    apartmentVideo: "",
    droneVideo: "",
    gallery: [],
  },
  settings: {
    maxGuests: 4,
  },
};

export const defaultIcal: Ical = { airbnb: "", booking: "" };
