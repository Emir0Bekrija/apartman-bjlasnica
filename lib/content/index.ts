import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getServiceClient } from "@/lib/supabase/admin";
import { defaultContent, defaultIcal } from "./defaults";
import { contentSchemas, publicContentKeys, type Ical, type SiteContent } from "./schema";

export const CONTENT_TAG = "content";

async function readRows(keys: readonly string[]) {
  const client = getServiceClient();
  if (!client) return new Map<string, unknown>();
  const { data, error } = await client.from("site_content").select("key,value").in("key", keys);
  if (error) {
    console.error("[content] read failed:", error.message);
    return new Map<string, unknown>();
  }
  return new Map(data.map((r) => [r.key as string, r.value as unknown]));
}

/** Public, editable site content. Falls back to demo defaults per key. */
export async function getContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("days");

  const rows = await readRows(publicContentKeys);
  const out = { ...defaultContent } as Record<string, unknown>;
  for (const key of publicContentKeys) {
    if (!rows.has(key)) continue;
    const parsed = contentSchemas[key].safeParse(rows.get(key));
    if (parsed.success) out[key] = parsed.data;
    else console.error(`[content] invalid "${key}" in database, using default`);
  }
  return out as SiteContent;
}

/** Private iCal URLs (server only). */
export async function getIcal(): Promise<Ical> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("days");
  const rows = await readRows(["ical"]);
  const parsed = contentSchemas.ical.safeParse(rows.get("ical"));
  return parsed.success ? parsed.data : defaultIcal;
}
