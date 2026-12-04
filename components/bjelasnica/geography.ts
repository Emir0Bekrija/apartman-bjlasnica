export type Point = [number, number];
export type Trail = {
  id: number;
  name: string | null;
  ref: string | null;
  grade: string | null;
  points: Point[];
  length: number;
  top: number;
  bottom: number;
};
export type Resort = {
  cols: number;
  rows: number;
  width: number;
  depth: number;
  origin: Point;
  metres: Point;
  summit: { point: Point; elevation: number };
  village: Point;
  trails: Trail[];
  lifts: { id: number; name: string | null; kind: string; points: Point[]; pylons: Point[] }[];
  buildings: { id: number; points: Point[]; station: boolean }[];
  roads: Point[][];
  trees: [number, number, number, number][];
};

export type Grade = "novice" | "easy" | "intermediate" | "advanced" | "unknown";
export const colors: Record<Grade, string> = {
  novice: "#258268",
  easy: "#257bc0",
  intermediate: "#c74451",
  advanced: "#263948",
  unknown: "#77699a",
};

export function gradeOf(value: string | null): Grade {
  if (value === "expert" || value === "freeride") return "advanced";
  return value && Object.hasOwn(colors, value) ? value as Grade : "unknown";
}

export const scale = 0.01;

export function readElevations(buffer: ArrayBuffer, resort: Resort) {
  const count = resort.cols * resort.rows;
  if (buffer.byteLength !== count * 2) throw new Error("Incomplete elevation grid");
  const view = new DataView(buffer);
  return Float32Array.from({ length: count }, (_, i) => view.getInt16(i * 2, true) / 10);
}

export function elevationSampler(resort: Resort, grid: Float32Array) {
  const { cols, rows, width, depth } = resort;
  return (x: number, z: number) => {
    const u = Math.min(cols - 1, Math.max(0, (x / width + 0.5) * (cols - 1)));
    const v = Math.min(rows - 1, Math.max(0, (z / depth + 0.5) * (rows - 1)));
    const i = Math.min(cols - 2, Math.floor(u));
    const j = Math.min(rows - 2, Math.floor(v));
    const tx = u - i;
    const tz = v - j;
    const a = grid[j * cols + i], b = grid[j * cols + i + 1];
    const c = grid[(j + 1) * cols + i], d = grid[(j + 1) * cols + i + 1];
    return tx + tz <= 1
      ? a + tx * (b - a) + tz * (c - a)
      : d + (1 - tx) * (c - d) + (1 - tz) * (b - d);
  };
}

export function trace(points: Point[], interval: number): Point[] {
  const samples: Point[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1];
    const [endX, endZ] = points[i];
    const steps = Math.ceil(Math.hypot(endX - x, endZ - z) / interval);
    for (let j = 1; j < steps; j++) {
      samples.push([x + (endX - x) * j / steps, z + (endZ - z) * j / steps]);
    }
    if (steps) samples.push(points[i]);
  }
  return samples;
}
