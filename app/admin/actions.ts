"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin, getAuthClient } from "@/lib/supabase/server";
import { getServiceClient } from "@/lib/supabase/admin";
import { MEDIA_BUCKET, supabaseUrl } from "@/lib/supabase/env";
import { contentSchemas, type ContentKey } from "@/lib/content/schema";
import { CONTENT_TAG } from "@/lib/content";
import { AVAILABILITY_TAG } from "@/lib/availability";

export type ActionResult = { ok: true } | { ok: false; error: string };

function db() {
  const client = getServiceClient();
  if (!client) throw new Error("SUPABASE_SECRET_KEY is not set");
  return client;
}

export async function saveContent(key: ContentKey, value: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!(key in contentSchemas)) return { ok: false, error: "Unknown section" };
    const parsed = contentSchemas[key].safeParse(value);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
    }
    const { error } = await db()
      .from("site_content")
      .upsert({ key, value: parsed.data, updated_at: new Date().toISOString() });
    if (error) return { ok: false, error: error.message };
    updateTag(CONTENT_TAG);
    if (key === "ical") updateTag(AVAILABILITY_TAG);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function setBookingStatus(id: string, status: "pending" | "confirmed" | "declined"): Promise<ActionResult> {
  try {
    await requireAdmin();
    z.uuid().parse(id);
    z.enum(["pending", "confirmed", "declined"]).parse(status);
    const { error } = await db().from("booking_requests").update({ status }).eq("id", id);
    if (error) return { ok: false, error: error.message };
    updateTag(AVAILABILITY_TAG);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function deleteBooking(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    z.uuid().parse(id);
    const { error } = await db().from("booking_requests").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    updateTag(AVAILABILITY_TAG);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

const allowedTypes = /^(image\/(jpeg|png|webp|avif|gif)|video\/(mp4|webm|quicktime))$/;

/** Signed upload URL so big files (videos) go straight from the browser to Supabase Storage. */
export async function createUploadUrl(
  filename: string,
  contentType: string,
): Promise<{ ok: true; path: string; token: string; publicUrl: string } | { ok: false; error: string }> {
  try {
    await requireAdmin();
    if (!allowedTypes.test(contentType)) return { ok: false, error: "Only images (jpg, png, webp, avif, gif) and videos (mp4, webm, mov) are allowed." };
    const ext = (filename.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
    const folder = contentType.startsWith("video") ? "videos" : "images";
    const path = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { data, error } = await db().storage.from(MEDIA_BUCKET).createSignedUploadUrl(path);
    if (error || !data) return { ok: false, error: error?.message ?? "Upload failed" };
    return {
      ok: true,
      path: data.path,
      token: data.token,
      publicUrl: `${supabaseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${data.path}`,
    };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function signOut(): Promise<void> {
  const client = await getAuthClient();
  await client?.auth.signOut();
}
