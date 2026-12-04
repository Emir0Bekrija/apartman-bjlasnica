export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** True when the public Supabase settings exist (needed for admin login). */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const MEDIA_BUCKET = "media";
