"use client";

import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  skiScenes,
  type Pt,
  type SceneKey,
  type SkiScene,
} from "@/components/skiRunScenes";

type Art = {
  src: string;
  /** Mirror the artwork. */
  flip: boolean;
  /** Width / height of the artwork. */
  aspect: number;
  /** Where his boots stand on the skis, as a share of the artwork (as drawn, before any mirroring). */
  anchor: readonly [number, number];
};
/** Which artwork Medo shows for each direction (swap here if needed). */
const GOING_RIGHT: Art = { src: "/mascot/medo-left.webp", flip: true, aspect: 600 / 461, anchor: [0.4, 0.85] };
const GOING_LEFT: Art = { src: "/mascot/medo-right.webp", flip: false, aspect: 600 / 467, anchor: [0.39, 0.86] };
const TRAIL = 8;
/** Spray scale relative to his height. */
const SPRAY = 1.3 / 100;
/** Portrait phones get their own picture. Same query as --sky-top in globals.css. */
const PORTRAIT = "(max-aspect-ratio: 4/5)";
const KEYS: SceneKey[] = ["desktop", "mobile"];
const SHOW: Record<SceneKey, string> = {
  desktop: "[@media(max-aspect-ratio:4/5)]:hidden",
  mobile: "hidden [@media(max-aspect-ratio:4/5)]:block",
};

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function subscribePortrait(cb: () => void) {
  const mq = window.matchMedia(PORTRAIT);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** Smooth curve through points (Catmull-Rom → cubic Bézier). */
function smooth(pts: readonly Pt[]) {
  const f = (n: number) => n.toFixed(1);
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    d += ` C ${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)}, ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/**
 * Cover-fit the picture to the stage with CSS alone (container units), so it is in the right
 * place from the very first paint — no measuring, no jump after the page loads.
 */
function worldStyle(sc: SkiScene): CSSProperties {
  const r = sc.w / sc.h;
  const width = `max(100cqw, calc(100cqh * ${r.toFixed(5)}))`;
  const height = `max(100cqh, calc(100cqw * ${(1 / r).toFixed(5)}))`;
  return {
    width,
    height,
    left: `calc((100cqw - ${width}) * ${sc.focusX})`,
    // when the height is cropped, crop more sky than snow
    top: `calc((100cqh - ${height}) * 0.6)`,
  };
}

/** Hangs a picture from the boots point: its height is --h, set while he moves. */
function artStyle(art: Art, shown: boolean): CSSProperties {
  const ax = art.flip ? 1 - art.anchor[0] : art.anchor[0];
  return {
    height: "var(--h, 0px)",
    width: `calc(var(--h, 0px) * ${art.aspect.toFixed(4)})`,
    left: `calc(var(--h, 0px) * ${(-ax * art.aspect).toFixed(4)})`,
    top: `calc(var(--h, 0px) * ${(-art.anchor[1]).toFixed(4)})`,
    transform: art.flip ? "scaleX(-1)" : undefined,
    opacity: shown ? 1 : 0,
  };
}

/** Extra size after the last gate and again after the finish line. */
function growAt(sc: SkiScene, y: number) {
  const g = sc.grow;
  return (
    1 +
    (g.afterGate - 1) * smoothstep(g.gateY, g.finishY, y) +
    (g.afterFinish - g.afterGate) * smoothstep(g.finishY, g.endY, y)
  );
}

/**
 * Medo races the giant slalom down the owner's picture of Bjelašnica.
 * The picture stays pinned while you scroll; he grows as he comes closer, passes behind the last
 * gate and the finish arch's pillar, crosses the line under the CILJ banner and slows to a stop.
 */
export function SkiRun({ label }: { label: string }) {
  const outer = useRef<HTMLElement>(null);
  const worlds = useRef<Partial<Record<SceneKey, HTMLDivElement | null>>>({});
  const track = useRef<SVGPathElement>(null);
  const medo = useRef<HTMLDivElement>(null);
  const imgGoingRight = useRef<HTMLImageElement>(null);
  const imgGoingLeft = useRef<HTMLImageElement>(null);
  const trail = useRef<(HTMLSpanElement | null)[]>([]);
  const covers = useRef<(SVGSVGElement | null)[]>([]);
  const lens = useRef({ L: 1, Lf: 1, Lrest: 0 });
  const scale = useRef(0); // screen px per picture px, for the active picture
  const lean = useRef(0);
  const reduce = useReducedMotion();

  const portrait = useSyncExternalStore(
    subscribePortrait,
    () => window.matchMedia(PORTRAIT).matches,
    () => false,
  );
  const active: SceneKey = portrait ? "mobile" : "desktop";
  const scene = skiScenes[active];
  const paths = useMemo(
    () => ({
      desktop: smooth(skiScenes.desktop.track),
      mobile: smooth(skiScenes.mobile.track),
    }),
    [],
  );

  const { scrollYProgress } = useScroll({
    target: outer,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 70,
    damping: 20,
    mass: 0.5,
  });
  const carved = useMotionValue(0);

  const place = useCallback(
    (raw: number) => {
      const path = track.current;
      const el = medo.current;
      const k = scale.current;
      if (!path || !el || !k) return;
      const { L, Lf, Lrest } = lens.current;
      const v = clamp(raw, 0, 1);
      const run =
        v <= scene.finishAt ? 0 : (v - scene.finishAt) / (1 - scene.finishAt);
      const s = reduce
        ? Lrest
        : v <= scene.finishAt
          ? (v / scene.finishAt) * Lf
          : Lf + (L - Lf) * (1 - (1 - run) ** 3);
      const at = (dist: number) => path.getPointAtLength(clamp(dist, 0, L));
      const heading = (dist: number) => {
        const a = at(dist - 2);
        const b = at(dist + 2);
        return Math.atan2(b.y - a.y, b.x - a.x);
      };
      const p = at(s);
      const h = heading(s);
      let dh = heading(s + 8) - heading(s - 8);
      if (dh > Math.PI) dh -= 2 * Math.PI;
      if (dh < -Math.PI) dh += 2 * Math.PI;
      const curv = dh / 16;
      const right = Math.cos(h) >= 0;
      const tall = scene.racerHeight(p.y) * growAt(scene, p.y); // in picture px
      const size = tall * SPRAY;
      const slow = 1 - run;

      // lean into the turns, a little pitch with the fall line, a tiny bob
      const pitch =
        clamp(
          (Math.atan2(Math.sin(h), Math.abs(Math.cos(h)) + 0.001) * 180) /
            Math.PI /
            4,
          -10,
          10,
        ) * (right ? 1 : -1);
      const target = reduce ? 0 : clamp(curv * 600, -18, 18) * slow + pitch;
      lean.current += (target - lean.current) * 0.3;
      const bob = reduce ? 0 : Math.sin(s * 0.15) * 0.6 * size * slow;

      // the box is a point at his boots; both pictures hang from it, so switching between them never jumps
      el.style.transform = `translate(${(p.x * k).toFixed(1)}px, ${((p.y + bob) * k).toFixed(1)}px) rotate(${lean.current.toFixed(2)}deg)`;
      // sized through --h, not scale(): a scaled will-change layer keeps the low resolution it was first drawn at and looks blurry
      el.style.setProperty("--h", `${(tall * k).toFixed(1)}px`);
      el.style.opacity = "1";
      if (imgGoingRight.current && imgGoingLeft.current) {
        imgGoingRight.current.style.opacity = right ? "1" : "0";
        imgGoingLeft.current.style.opacity = right ? "0" : "1";
      }
      // the last gate and the finish arch are in front of him until he passes their ground line
      covers.current.forEach((svg, i) => {
        if (svg)
          svg.style.zIndex = p.y < scene.occluders[i].groundY ? "3" : "1";
      });
      carved.set(reduce ? 0 : s / L);

      // powder thrown to the outside of each turn, fading in the run-out
      const power =
        reduce || v < 0.002 ? 0 : clamp(0.3 + Math.abs(curv) * 30, 0, 1) * slow;
      const out = curv >= 0 ? -1 : 1;
      trail.current.forEach((dot, i) => {
        if (!dot) return;
        const back = s - (i + 1) * 6 * size;
        const q = at(back);
        const hb = heading(back);
        const off = out * (1 + i * 1.2) * power * size;
        const x = q.x - Math.sin(hb) * off;
        const y = q.y + Math.cos(hb) * off;
        const puff = size * k * (1 - i * 0.07) * (0.6 + power * 0.6);
        dot.style.transform = `translate(${(x * k).toFixed(1)}px, ${(y * k).toFixed(1)}px) translate(-50%, -50%) scale(${puff.toFixed(3)})`;
        dot.style.opacity =
          back > 0 ? String(Math.max(power * (0.85 - i * 0.09), 0)) : "0";
      });
    },
    [reduce, scene, carved],
  );

  useMotionValueEvent(progress, "change", place);

  // measure the racing line of the active picture
  useLayoutEffect(() => {
    const path = track.current;
    if (!path) return;
    const L = path.getTotalLength();
    let Lf = L * 0.9;
    let Lrest = 0;
    let best = Infinity;
    const [rx, ry] = scene.track[scene.restAt];
    let found = false;
    for (let dist = 0; dist <= L; dist += 2) {
      const pt = path.getPointAtLength(dist);
      if (!found && pt.y >= scene.finishY) {
        Lf = dist;
        found = true;
      }
      const gap = (pt.x - rx) ** 2 + (pt.y - ry) ** 2;
      if (gap < best) {
        best = gap;
        Lrest = dist;
      }
    }
    lens.current = { L, Lf, Lrest };
    place(progress.get());
  }, [scene, place, progress]);

  // follow the active picture's on-screen size (the picture itself is placed by CSS)
  useEffect(() => {
    const el = worlds.current[active];
    if (!el) return;
    const ro = new ResizeObserver(() => {
      scale.current = el.clientWidth / skiScenes[active].w;
      place(progress.get());
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [active, place, progress]);

  return (
    <section
      ref={outer}
      className="relative h-[260vh] bg-snow motion-reduce:h-[100svh]"
    >
      <div
        role="img"
        aria-label={label}
        className="sticky top-0 h-[100svh] w-full overflow-hidden bg-snow [container-type:size]"
      >
        {KEYS.map((key) => {
          const sc = skiScenes[key];
          const live = key === active;
          return (
            <div
              key={key}
              ref={(el) => {
                worlds.current[key] = el;
              }}
              className={`absolute ${SHOW[key]}`}
              style={worldStyle(sc)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sc.src}
                alt=""
                width={sc.w}
                height={sc.h}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="absolute inset-0 h-full w-full select-none"
              />

              {/* blend the sky into the Olympic section above (the picture darkens a little at its edges) and the snow into the Mountain section below */}
              <div className="absolute inset-x-0 top-0 h-[7%] bg-gradient-to-b from-[var(--sky-top)] to-transparent" />
              <div className="absolute inset-x-0 bottom-0 h-[9%] bg-gradient-to-t from-[var(--slope-snow)] via-[var(--slope-snow)]/60 to-transparent" />

              {live && (
                <>
                  {/* racing line: faint groove + what he has carved so far */}
                  <svg
                    width="100%"
                    height="100%"
                    viewBox={`0 0 ${sc.w} ${sc.h}`}
                    preserveAspectRatio="none"
                    className="absolute inset-0 z-[1]"
                    aria-hidden
                  >
                    <path
                      d={paths[key]}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray="1 6"
                      opacity="0.55"
                    />
                    <motion.path
                      d={paths[key]}
                      fill="none"
                      stroke="#9fbad6"
                      strokeWidth="3"
                      strokeLinecap="round"
                      opacity="0.55"
                      style={{ pathLength: carved }}
                    />
                    <motion.path
                      ref={track}
                      d={paths[key]}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      style={{ pathLength: carved }}
                    />
                  </svg>

                  {/* powder */}
                  {Array.from({ length: TRAIL }, (_, i) => (
                    <span
                      key={i}
                      ref={(el) => {
                        trail.current[i] = el;
                      }}
                      aria-hidden
                      className="absolute left-0 top-0 z-[2] h-2 w-2 rounded-full bg-white opacity-0 shadow-[0_0_4px_1px_rgba(255,255,255,0.9)]"
                    />
                  ))}

                  {/* Medo */}
                  <div
                    ref={medo}
                    aria-hidden
                    className="absolute left-0 top-0 z-[2] h-0 w-0 opacity-0 will-change-transform"
                  >
                    {[
                      { art: GOING_RIGHT, ref: imgGoingRight, shown: true },
                      { art: GOING_LEFT, ref: imgGoingLeft, shown: false },
                    ].map(({ art, ref, shown }) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={art.src}
                        ref={ref}
                        src={art.src}
                        alt=""
                        draggable={false}
                        className="absolute max-w-none drop-shadow-[0_4px_4px_rgba(30,42,61,0.35)] transition-opacity duration-100"
                        style={artStyle(art, shown)}
                      />
                    ))}
                  </div>
                </>
              )}

              {/* the last gate and the finish arch, cut from the same picture: invisible on their own, they hide him while he is behind them */}
              {live &&
                sc.occluders.map((o, i) => (
                  <svg
                    key={i}
                    ref={(el) => {
                      covers.current[i] = el;
                    }}
                    width="100%"
                    height="100%"
                    viewBox={`0 0 ${sc.w} ${sc.h}`}
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 z-[3]"
                    aria-hidden
                  >
                    <defs>
                      <clipPath id={`ski-run-${key}-cover-${i}`}>
                        {o.polys.map((poly, j) => (
                          <polygon
                            key={j}
                            points={poly.map(([x, y]) => `${x},${y}`).join(" ")}
                          />
                        ))}
                      </clipPath>
                    </defs>
                    <image
                      href={sc.src}
                      width={sc.w}
                      height={sc.h}
                      clipPath={`url(#ski-run-${key}-cover-${i})`}
                    />
                  </svg>
                ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
