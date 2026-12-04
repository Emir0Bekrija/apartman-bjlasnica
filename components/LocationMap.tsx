"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

type Props = {
  lat: number;
  lng: number;
  title: string;
  address: string;
  directionsLabel: string;
};

/** Interactive OpenStreetMap with a pin on the building (tiles warmed slightly via CSS). */
export function LocationMap({ lat, lng, title, address, directionsLabel }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let map: import("leaflet").Map | undefined;
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled) return;
      map = L.map(el, { center: [lat, lng], zoom: 15, scrollWheelZoom: false, attributionControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const icon = L.divIcon({
        className: "",
        iconSize: [56, 66],
        iconAnchor: [28, 64],
        popupAnchor: [0, -60],
        html: `<div style="position:relative;width:56px;height:66px">
          <svg width="56" height="66" viewBox="0 0 56 66" style="position:absolute;inset:0;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35))">
            <path d="M28 2C14 2 4 12 4 26c0 18 24 38 24 38s24-20 24-38C52 12 42 2 28 2z" fill="#c9a24a" stroke="#faf7f2" stroke-width="3"/>
          </svg>
          <img src="/mascot/medo-small.webp" alt="" style="position:absolute;z-index:300;left:12px;top:8px;width:32px;height:32px;object-fit:cover;object-position:top;border-radius:50%;background:#2b2b2e"/>
        </div>`,
      });

      const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
      const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
      L.marker([lat, lng], { icon, title })
        .addTo(map)
        .bindPopup(
          `<strong style="font-size:14px">${esc(title)}</strong><br/><span style="color:#555">${esc(address)}</span><br/>
           <a href="${directions}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;color:#9e2b25;font-weight:600">${esc(directionsLabel)} →</a>`,
        );

      // Allow wheel zoom only after the visitor clicks the map.
      map.on("click", () => map?.scrollWheelZoom.enable());
      map.on("mouseout", () => map?.scrollWheelZoom.disable());
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [lat, lng, title, address, directionsLabel]);

  return <div ref={ref} className="location-map relative isolate z-0 h-[420px] w-full bg-stone" />;
}
