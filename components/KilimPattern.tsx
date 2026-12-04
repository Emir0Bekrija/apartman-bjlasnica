/**
 * Bosnian ćilim (kilim) runner: stepped diamonds, "kuke" hooks and striped borders,
 * in ćilim red, ochre, indigo, cream and charcoal. Drawn at real pixel size.
 */

const RED = "#9e2b25";
const OCHRE = "#c9a24a";
const INDIGO = "#1f3fa8";
const CREAM = "#faf7f2";
const CHAR = "#2b2b2e";

/** Base tile size; scale the pattern to fit other heights. */
export const KILIM_TILE_W = 64;
export const KILIM_TILE_H = 28;

/** Points of a stepped (woven-looking) diamond. */
function stepped(cx: number, cy: number, r: number, s = 2): string {
  const q: [number, number][] = [];
  for (let i = 0; i < r / s; i++) {
    q.push([i * s, -r + i * s], [(i + 1) * s, -r + i * s]);
  }
  q.push([r, 0]);
  const rot = ([x, y]: [number, number]): [number, number] => [-y, x];
  const all: [number, number][] = [];
  let cur = q;
  for (let k = 0; k < 4; k++) {
    all.push(...cur);
    cur = cur.map(rot);
  }
  return all.map(([x, y]) => `${cx + x},${cy + y}`).join(" ");
}

/** The tile contents (64×28). */
function KilimTile() {
  const cy = 14;
  return (
    <>
      {/* borders */}
      <rect width="64" height="28" fill={RED} />
      <rect width="64" height="2.5" fill={CHAR} />
      <rect y="2.5" width="64" height="2" fill={OCHRE} />
      <rect y="23.5" width="64" height="2" fill={OCHRE} />
      <rect y="25.5" width="64" height="2.5" fill={CHAR} />
      {/* little triangle teeth along the borders */}
      {[0, 8, 16, 24, 32, 40, 48, 56].map((x) => (
        <g key={x}>
          <polygon points={`${x},4.5 ${x + 4},7.5 ${x + 8},4.5`} fill={CHAR} opacity="0.55" />
          <polygon points={`${x},23.5 ${x + 4},20.5 ${x + 8},23.5`} fill={CHAR} opacity="0.55" />
        </g>
      ))}
      {/* main stepped medallion */}
      <polygon points={stepped(16, cy, 9)} fill={CREAM} />
      <polygon points={stepped(16, cy, 6)} fill={INDIGO} />
      <polygon points={stepped(16, cy, 3)} fill={OCHRE} />
      <rect x="15" y={cy - 1} width="2" height="2" fill={RED} />
      {/* "kuka" hook motif */}
      <polygon points={stepped(48, cy, 6)} fill={OCHRE} />
      <polygon points={stepped(48, cy, 3)} fill={CHAR} />
      <path d={`M40 ${cy - 6} h2 v-2 h2 M56 ${cy - 6} h-2 v-2 h-2 M40 ${cy + 6} h2 v2 h2 M56 ${cy + 6} h-2 v2 h-2`} stroke={CREAM} strokeWidth="1.6" fill="none" />
      {/* small connectors */}
      <rect x="30" y={cy - 1.5} width="4" height="3" fill={CREAM} />
      <rect x="62" y={cy - 1.5} width="2" height="3" fill={CREAM} />
      <rect x="0" y={cy - 1.5} width="2" height="3" fill={CREAM} />
    </>
  );
}

/** A <pattern> definition. `transform` is an SVG transform string (translate/skew/scale). */
export function KilimPatternDef({ id, height = KILIM_TILE_H, transform = "" }: { id: string; height?: number; transform?: string }) {
  const k = height / KILIM_TILE_H;
  return (
    <pattern
      id={id}
      patternUnits="userSpaceOnUse"
      width={KILIM_TILE_W}
      height={KILIM_TILE_H}
      patternTransform={`${transform} scale(${k})`.trim()}
    >
      <KilimTile />
    </pattern>
  );
}

/** A straight horizontal kilim runner, full width. */
export function KilimBand({ id, height = 28, className = "" }: { id: string; height?: number; className?: string }) {
  return (
    <svg aria-hidden className={`block w-full ${className}`} height={height} style={{ height }}>
      <defs>
        <KilimPatternDef id={id} height={height} />
      </defs>
      <rect width="100%" height={height} fill={`url(#${id})`} />
    </svg>
  );
}
