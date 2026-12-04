/** Helpers that turn pasted links into embeddable URLs. Safe on server and client. */

export function youtubeId(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]{6,})/);
      if (m) return m[2];
    }
  } catch {
    /* not a URL */
  }
  return null;
}

export function instagramEmbed(url: string): string | null {
  const m = url.match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)/);
  if (!m) return null;
  const kind = m[1] === "reels" ? "reel" : m[1];
  return `https://www.instagram.com/${kind}/${m[2]}/embed`;
}

export function tiktokEmbed(url: string): string | null {
  const m = url.match(/tiktok\.com\/.*\/video\/(\d+)/) ?? url.match(/tiktok\.com\/embed\/(?:v2\/)?(\d+)/);
  return m ? `https://www.tiktok.com/embed/v2/${m[1]}` : null;
}

export type VideoSource =
  | { kind: "youtube"; id: string }
  | { kind: "file"; src: string }
  | { kind: "none" };

/** A media field may hold a YouTube link or a direct video file URL (e.g. Supabase Storage). */
export function videoSource(url: string): VideoSource {
  if (!url) return { kind: "none" };
  const id = youtubeId(url);
  if (id) return { kind: "youtube", id };
  return { kind: "file", src: url };
}
