import * as T from "three";
import { scale, type Point, type Resort } from "./geography";

export type Height = (x: number, z: number) => number;
const up = new T.Vector3(0, 1, 0);

export function makeParts() {
  const box = new T.BoxGeometry();
  const round = new T.SphereGeometry(0.5, 9, 6);
  const tube = new T.CylinderGeometry(0.5, 0.5, 1, 7);
  // Extrude a gable along its ridge so the walls can use the mapped footprint.
  const gableShape = new T.Shape().moveTo(-0.5, 0).lineTo(0.5, 0).lineTo(0, 1).closePath();
  const gable = new T.ExtrudeGeometry(gableShape, { depth: 1, bevelEnabled: false });
  gable.translate(0, 0, -0.5);
  const palette = new Map<string, T.MeshStandardMaterial>();
  function piece(parent: T.Object3D, shape: T.BufferGeometry, color: string,
    x: number, y: number, z: number, w: number, h: number, d: number) {
    if (!palette.has(color)) palette.set(color, new T.MeshStandardMaterial({ color, roughness: 0.87 }));
    const mesh = new T.Mesh(shape, palette.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  function rod(parent: T.Object3D, color: string, a: T.Vector3, b: T.Vector3, diameter: number) {
    const middle = a.clone().lerp(b, 0.5);
    const part = piece(parent, tube, color, middle.x, middle.y, middle.z, diameter, a.distanceTo(b), diameter);
    part.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    return part;
  }
  return { box, round, tube, gable, piece, rod };
}
type Parts = ReturnType<typeof makeParts>;
const snow = "#f0f9fc";
const steel = "#425867";
const wood = "#795244";
const warm = "#ffc474";
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

export function addTrees(scene: T.Scene, trees: Resort["trees"], height: Height) {
  const treeMaterial = new T.MeshStandardMaterial({ roughness: 0.94 });
  const needle = new T.CylinderGeometry(0.045, 1, 1, 6);
  const positions = needle.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    const noise = Math.sin(Math.atan2(z, x) * 5 + 2) * 0.102 + 1;
    positions.setXYZ(i, x * noise, positions.getY(i), z * noise);
  }
  needle.computeVertexNormals();
  const trunks = new T.InstancedMesh(new T.CylinderGeometry(0.6, 1, 1, 6), treeMaterial, trees.length);
  const green = new T.InstancedMesh(needle, treeMaterial, trees.length * 3);
  const white = new T.InstancedMesh(needle, treeMaterial, trees.length * 3);
  const dummy = new T.Object3D();
  const color = new T.Color();
  trees.forEach(([x, z, size, variant], index) => {
    const bottom = height(x, z);
    const h = size * 0.273;
    const r = h * (0.26 + 0.04 * variant);
    dummy.rotation.y = index * 2.39996;
    dummy.position.set(x * scale, bottom + h * 0.22, z * scale);
    dummy.scale.set(r * 0.16, h * 0.49, r * 0.16);
    dummy.updateMatrix();
    trunks.setMatrixAt(index, dummy.matrix);
    trunks.setColorAt(index, color.set("#604c42"));
    for (let layer = 0; layer < 3; layer++) {
      const at = index * 3 + layer;
      const spread = r * (1 - layer * 0.22);
      const center = bottom + h * (0.36 + 0.21 * layer);
      dummy.position.y = center;
      dummy.scale.set(spread, h * 0.51, spread);
      dummy.updateMatrix();
      green.setMatrixAt(at, dummy.matrix);
      green.setColorAt(at, color.set(["#274f51", "#416457", "#34565c"][variant]));
      dummy.position.y = center + h * 0.073;
      dummy.scale.set(spread * 0.83, h * 0.45, spread * 0.83);
      dummy.updateMatrix();
      white.setMatrixAt(at, dummy.matrix);
      white.setColorAt(at, color.set(["#d1e2e8", "#edf5f7", "#b7d0da"][variant]));
    }
  });
  scene.add(trunks, green, white);
}

export function addLodges(scene: T.Object3D, resort: Resort, height: Height, parts: Parts) {
  const { piece, gable, box } = parts;
  for (const building of resort.buildings) {
    const footprint = building.points.slice(0, -1);
    const center = footprint.reduce(([sx, sz], [x, z]) => [sx + x / footprint.length, sz + z / footprint.length], [0, 0]);
    let angle = 0;
    let longest = 0;
    footprint.forEach(([x, z], i) => {
      const next = footprint[(i + 1) % footprint.length];
      const length = Math.hypot(x - next[0], z - next[1]);
      if (length > longest) {
        longest = length;
        angle = Math.atan2(x - next[0], z - next[1]);
      }
    });
    const c = Math.cos(angle), s = Math.sin(angle);
    const projected = footprint.map(([x, z]) => {
      const dx = (x - center[0]) * scale, dz = (z - center[1]) * scale;
      return [dx * c - dz * s, dx * s + dz * c];
    });
    const xs = projected.map(p => p[0]), zs = projected.map(p => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs);
    if (w < 0.025 || d < 0.025) continue;
    const shiftX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const shiftZ = (Math.min(...zs) + Math.max(...zs)) / 2;
    const x = center[0] + (shiftX * c + shiftZ * s) / scale;
    const z = center[1] + (shiftZ * c - shiftX * s) / scale;
    const group = new T.Group();
    group.position.set(x * scale, height(x, z), z * scale);
    group.rotation.y = angle;
    const h = Math.max(0.09, Math.min(w, d) * 0.68);
    piece(group, box, "#58636b", 0, h * 0.08, 0, w, h * 0.52, d);
    piece(group, box, building.station ? steel : wood, 0, h * 0.63, 0, w, h * 0.86, d);
    piece(group, gable, "#465c67", 0, h * 1.05, 0, w * 1.16, h * 0.69, d * 1.1);
    piece(group, gable, snow, 0, h * 1.15, 0, w * 1.19, h * 0.68, d * 1.14);
    for (const face of [-1, 1]) {
      for (const shift of [-0.27, 0, 0.27]) {
        piece(group, box, warm, shift * w, h * 0.66, face * d * 0.502, w * 0.1, h * 0.23, 0.006);
      }
    }
    scene.add(group);
  }
}

export function liftStation(parts: Parts, at: T.Vector3, heading: number) {
  const g = new T.Group();
  g.position.copy(at);
  g.rotation.y = heading;
  parts.piece(g, parts.box, steel, 0, 0.075, 0, 0.26, 0.15, 0.34);
  parts.piece(g, parts.box, wood, 0.085, 0.19, 0, 0.13, 0.22, 0.32);
  parts.piece(g, parts.box, "#748d99", -0.03, 0.24, 0, 0.32, 0.14, 0.38);
  parts.piece(g, parts.box, snow, -0.03, 0.316, 0, 0.33, 0.035, 0.39);
  parts.piece(g, parts.box, warm, 0.153, 0.21, 0, 0.007, 0.08, 0.19);
  return g;
}

export function liftTower(parts: Parts, base: T.Vector3, top: number, heading: number) {
  const g = new T.Group();
  g.position.copy(base);
  g.rotation.y = heading;
  const { piece, box, rod } = parts;
  piece(g, box, "#94a2a7", 0, 0.013, 0, 0.12, 0.055, 0.1);
  rod(g, steel, vec(0, 0, 0), vec(0, top, 0), 0.037);
  piece(g, box, steel, 0, top, 0, 0.27, 0.024, 0.055);
  for (const x of [-0.102, 0.102]) {
    rod(g, "#6c828a", vec(0, top - 0.11, 0), vec(x, top, 0), 0.013);
    piece(g, box, "#344a50", x, top + 0.016, 0, 0.052, 0.033, 0.084);
  }
  return g;
}

export function chair(parts: Parts) {
  const g = new T.Group();
  const frame = "#4a606c";
  const { piece, rod, box } = parts;
  rod(g, frame, vec(0, 0, 0), vec(0, -0.112, 0.012), 0.009);
  rod(g, frame, vec(0, -0.112, 0.012), vec(0, -0.151, 0.045), 0.009);
  piece(g, box, "#a74f42", 0, -0.164, 0.046, 0.129, 0.054, 0.018);
  piece(g, box, "#bd6450", 0, -0.188, 0.019, 0.132, 0.017, 0.077);
  piece(g, box, frame, 0, -0.166, -0.022, 0.142, 0.009, 0.01);
  for (const x of [-0.066, 0.066]) {
    rod(g, frame, vec(x, -0.14, 0.046), vec(x, -0.167, -0.021), 0.009);
  }
  return g;
}

export function skier(parts: Parts, jacket: string) {
  const g = new T.Group();
  const { piece, rod, box, round } = parts;
  piece(g, round, jacket, 0, 0.082, 0, 0.048, 0.065, 0.052).rotation.x = 0.42;
  piece(g, round, "#253947", 0, 0.127, -0.018, 0.036, 0.035, 0.035);
  piece(g, box, "#91b9cb", 0, 0.127, -0.034, 0.027, 0.01, 0.009);
  for (const side of [-1, 1]) {
    const x = side * 0.017;
    rod(g, "#243d51", vec(x, 0.01, 0.013), vec(x, 0.063, 0), 0.016);
    rod(g, jacket, vec(x, 0.097, 0), vec(side * 0.037, 0.066, -0.026), 0.014);
    rod(g, steel, vec(side * 0.038, 0.07, -0.023), vec(side * 0.062, 0, 0.045), 0.005);
    piece(g, box, "#eb8c58", x, 0.006, -0.014, 0.013, 0.009, 0.145);
  }
  return g;
}

export function raceGate(parts: Parts, x: number, z: number, height: Height, heading: number,
  color: string, finish = false) {
  const g = new T.Group();
  g.position.set(x * scale, height(x, z), z * scale);
  g.rotation.y = heading;
  const span = finish ? 0.37 : 0.115;
  const top = finish ? 0.275 : 0.145;
  for (const side of [-1, 1]) {
    const lx = side * span / 2;
    const ground = height(x + Math.cos(heading) * lx / scale, z - Math.sin(heading) * lx / scale) - g.position.y;
    parts.rod(g, color, vec(lx, ground, 0), vec(lx, top, 0), finish ? 0.024 : 0.011);
  }
  parts.piece(g, parts.box, color, 0, top - 0.023, 0, span, 0.05, 0.009);
  if (finish) {
    for (let i = 0; i < 10; i++) {
      parts.piece(g, parts.box, snow, (i - 4.5) * span / 10, top - 0.021 + (i % 2 ? 0.012 : -0.012),
        0.005, span / 10, 0.022, 0.004);
    }
  }
  return g;
}

export function trailSign(parts: Parts, at: T.Vector3, color: string) {
  const g = new T.Group();
  g.position.copy(at);
  parts.piece(g, parts.box, wood, 0, 0.084, 0, 0.014, 0.17, 0.017);
  const sign = parts.piece(g, parts.box, color, 0, 0.157, 0, 0.115, 0.058, 0.016);
  parts.piece(g, parts.box, snow, 0, 0.157, -0.01, 0.055, 0.009, 0.002);
  sign.rotation.y = 0.14;
  return g;
}

export function addRocks(scene: T.Scene, height: Height, points: Point[]) {
  const shapes = new T.DodecahedronGeometry(1, 0);
  const rock = new T.InstancedMesh(shapes, new T.MeshStandardMaterial({ color: "#8c9da9", roughness: 1 }), points.length);
  const object = new T.Object3D();
  points.forEach(([x, z], i) => {
    const size = 0.045 + ((i * 43) % 71) / 750;
    object.position.set(x * scale, height(x, z) - size * 0.34, z * scale);
    object.rotation.set(i * 0.28, i * 2.4, i * 0.74);
    object.scale.set(size * 1.6, size, size * 1.25);
    object.updateMatrix();
    rock.setMatrixAt(i, object.matrix);
  });
  scene.add(rock);
}
