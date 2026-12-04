import type { CSSProperties } from "react";
import { KilimPatternDef } from "./KilimPattern";

type Variant = "diagonal" | "m" | "w";

/** Shapes as fractions: x across the width, y within the free band (0 = high, 1 = low). */
const shapes: Record<Variant, [number, number][]> = {
  diagonal: [
    [0, 0],
    [1, 1],
  ],
  // wide, stretched "M": low – peak – dip – peak – low
  m: [
    [0, 1],
    [0.25, 0],
    [0.5, 0.7],
    [0.75, 0],
    [1, 1],
  ],
  // wide, stretched "W": high – valley – rise – valley – high
  w: [
    [0, 0],
    [0.25, 1],
    [0.5, 0.3],
    [0.75, 1],
    [1, 0],
  ],
};

const PLANK = 22;
const RUNNER = 34;
const LED_GLOW = 6;

// Height + matching negative margin so the divider overlays the bottom of the section above.
const SIZE_PLAIN = "h-[70px] -mt-[70px] sm:h-[100px] sm:-mt-[100px] lg:h-[130px] lg:-mt-[130px]";
const SIZE_KILIM = "h-[110px] -mt-[110px] sm:h-[140px] sm:-mt-[140px] lg:h-[170px] lg:-mt-[170px]";

type Props = {
  /** Unique id per divider on the page (used for SVG defs). */
  id: string;
  variant: Variant;
  /** Background colour of the section below. The part above the plank is transparent. */
  to: string;
  flip?: boolean;
  /** Lay a Bosnian ćilim runner along the top of the plank. */
  kilim?: boolean;
  /** Texture of the section below (same class + opacity), so it starts right under the plank. */
  texture?: { className: string; opacity: number };
  className?: string;
};

/**
 * Wooden plank divider with a warm LED strip under it, optionally with a ćilim runner on top.
 * It overlays the bottom of the section above (transparent there), so that section's
 * textures and snow run all the way to the plank.
 *
 * All geometry is done in CSS (container units + atan2), so the server-rendered HTML is already
 * correct at any width: no measuring, no stretching, nothing waits for JavaScript. Each straight
 * segment is a strip skewed to its slope; inside it the runner and wood are drawn at real pixels.
 */
export function WoodDivider({ id, variant, to, flip, kilim, texture, className = "" }: Props) {
  const runner = kilim ? RUNNER : 0;
  // vertical room for the shape: divider height − runner − plank − 10px
  const free = `(100cqh - ${runner + PLANK + 10}px)`;
  const yAt = (fy: number, offset: number) => `calc(${3 + offset}px + ${fy} * ${free})`;

  const pts = shapes[variant].map(([fx, fy]) => [flip ? 1 - fx : fx, fy] as const).sort((a, b) => a[0] - b[0]);

  // Area under the plank = the section below, clipped along the plank's bottom edge.
  // The layer reaches 2px past the bottom so no sub-pixel seam shows where the next section begins.
  const belowClip = `polygon(${pts
    .map(([fx, fy]) => `${(fx * 100).toFixed(3)}% ${yAt(fy, runner + PLANK - 0.5)}`)
    .join(", ")}, 100% 100%, 0% 100%)`;

  return (
    <div
      aria-hidden
      className={`pointer-events-none relative z-10 w-full ${kilim ? SIZE_KILIM : SIZE_PLAIN} ${className}`}
      style={{ containerType: "size" }}
    >
      <div className="absolute inset-x-0 -bottom-0.5 top-0" style={{ backgroundColor: to, clipPath: belowClip }}>
        {texture && (
          // anchored to the divider's bottom edge so the tiles line up with the section's own texture below
          <div
            className={`absolute inset-0 ${texture.className}`}
            style={{ opacity: texture.opacity, backgroundPosition: "left calc(100% - 2px)" }}
          />
        )}
      </div>

      {/* shared defs, referenced by every segment strip */}
      <svg width="0" height="0" className="absolute" focusable="false">
        <defs>
          <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.004 0.3" numOctaves="3" seed="11" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.29  0 0 0 0 0.18  0 0 0 0 0.09  1.9 0 0 0 -0.75" />
          </filter>
          {kilim && <KilimPatternDef id={`${id}-kilim`} height={RUNNER} />}
        </defs>
      </svg>

      {pts.slice(0, -1).map(([fx, fy], i) => {
        const [fx2, fy2] = pts[i + 1];
        const dx = `calc(${fx2 - fx} * 100cqw)`;
        const dy = `calc(${fy2 - fy} * ${free})`;
        const strip: CSSProperties = {
          left: `calc(${fx} * 100cqw)`,
          top: yAt(fy, 0),
          // 1px overlap into the next segment hides any hairline seam at the joint
          width: `calc(${fx2 - fx} * 100cqw + 1px)`,
          height: runner + PLANK + LED_GLOW,
          transformOrigin: "0 0",
          // skewY keeps everything parallel to this segment, and joints meet with no gaps
          transform: `skewY(atan2(${dy}, ${dx}))`,
        };
        return (
          <div key={i} className="absolute overflow-visible" style={strip}>
            {/* ćilim runner */}
            {kilim && (
              <svg className="absolute left-0 top-0 block" width="100%" height={RUNNER + 0.5}>
                <rect width="100%" height={RUNNER + 0.5} fill={`url(#${id}-kilim)`} />
              </svg>
            )}

            {/* wooden plank */}
            <svg className="absolute left-0 block" style={{ top: runner }} width="100%" height={PLANK}>
              <rect width="100%" height={PLANK} fill="#7a4f2a" />
              <rect width="100%" height={PLANK} filter={`url(#${id}-grain)`} />
            </svg>
            <div
              className="absolute inset-x-0"
              style={{
                top: runner,
                height: PLANK,
                opacity: 0.6,
                background: "linear-gradient(to bottom, rgba(255,255,255,0.22), rgba(255,255,255,0) 50%, rgba(0,0,0,0.35))",
              }}
            />
            <div className="absolute inset-x-0" style={{ top: runner - 0.75, height: 1.5, background: "rgba(226,196,124,0.55)" }} />

            {/* LED strip */}
            <div
              className="absolute inset-x-0"
              style={{ top: runner + PLANK + 1 - LED_GLOW / 2, height: LED_GLOW, background: "#ffb347", filter: "blur(3px)" }}
            />
            <div className="absolute inset-x-0" style={{ top: runner + PLANK + 0.25, height: 1.5, background: "#ffd79a" }} />
          </div>
        );
      })}
    </div>
  );
}
