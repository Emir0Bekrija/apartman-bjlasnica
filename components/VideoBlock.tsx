"use client";

import { useState } from "react";
import { videoSource } from "@/lib/embeds";

type Props = {
  url: string;
  title: string;
  /** Poster image for direct video files. */
  poster?: string;
  /** Background mode: autoplay muted loop, no controls. */
  ambient?: boolean;
  playLabel?: string;
  className?: string;
};

/**
 * Plays a YouTube link or a direct video file (e.g. from Supabase Storage).
 * YouTube loads only after a click (privacy + performance), unless ambient.
 */
export function VideoBlock({ url, title, poster, ambient, playLabel = "Play", className = "" }: Props) {
  const src = videoSource(url);
  const [playing, setPlaying] = useState(false);

  if (src.kind === "none") return null;

  if (src.kind === "file") {
    return ambient ? (
      <video className={`h-full w-full object-cover ${className}`} src={src.src} poster={poster || undefined} autoPlay muted loop playsInline preload="metadata" />
    ) : (
      <video className={`h-full w-full bg-black object-cover ${className}`} src={src.src} poster={poster || undefined} controls playsInline preload="metadata" title={title} />
    );
  }

  const params = ambient
    ? `autoplay=1&mute=1&loop=1&playlist=${src.id}&controls=0&modestbranding=1&playsinline=1`
    : "autoplay=1&rel=0&modestbranding=1";

  if (ambient || playing) {
    return (
      <iframe
        className={`h-full w-full ${ambient ? "pointer-events-none scale-[1.35]" : ""} ${className}`}
        src={`https://www.youtube-nocookie.com/embed/${src.id}?${params}`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className={`group relative block h-full w-full overflow-hidden bg-black ${className}`}
      aria-label={`${playLabel}: ${title}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={poster || `https://i.ytimg.com/vi/${src.id}/hqdefault.jpg`}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-cilim/90 text-snow shadow-led transition group-hover:scale-110">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </span>
    </button>
  );
}
