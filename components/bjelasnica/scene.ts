import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { colors, elevationSampler, gradeOf, scale, trace, type Point, type Resort } from "./geography";
import { addLodges, addRocks, addTrees, chair, liftStation, liftTower, makeParts, raceGate, skier, trailSign, type Height } from "./miniatures";

export type Labels = { summit: HTMLElement | null; village: HTMLElement | null; apartment: HTMLElement | null };
export type SceneOptions = {
  apartment?: { lat: number; lng: number };
  reducedMotion: boolean;
  selectTrail: (id: number) => void;
  onContextLost: () => void;
};

function gridGeometry(resort: Resort, height: Height) {
  const { width, depth, cols, rows } = resort;
  const geometry = new T.PlaneGeometry(width * scale, depth * scale, cols - 1, rows - 1);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    positions.setY(i, height(x / scale, z / scale));
  }
  // Match the diagonal used by the DEM sampler.
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;
  const shades = new Float32Array(positions.count * 3);
  const snow = new T.Color("#f4f9fb"), ice = new T.Color("#a8c6dd"), stone = new T.Color("#9aafbe");
  const forestShade = new T.Color("#b2c8ce");
  const woods = new Set(resort.trees.map(([x, z]) => `${Math.round(x / 33)},${Math.round(z / 33)}`));
  const color = new T.Color();
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i), y = positions.getY(i);
    const drift = 0.5 + 0.5 * Math.sin(x * 1.66 + Math.cos(z * 2.8)) * Math.sin(z * 1.8);
    const steepness = 1 - normals.getY(i);
    color.copy(snow).lerp(ice, Math.min(0.65, steepness * 0.83 + drift * 0.1));
    if (woods.has(`${Math.round(x / scale / 33)},${Math.round(z / scale / 33)}`)) color.lerp(forestShade, 0.28);
    if (y > 7.4) color.lerp(stone, Math.min(0.45, Math.max(0, steepness - 0.19) * 1.22 * drift));
    shades.set([color.r, color.g, color.b], i * 3);
  }
  geometry.setAttribute("color", new T.BufferAttribute(shades, 3));
  return geometry;
}

function terrainBase(resort: Resort, height: Height) {
  const { width, depth, cols, rows } = resort;
  const x = width / 2, z = depth / 2;
  const edge: Point[] = [];
  for (let i = 0; i < cols; i++) edge.push([-x + width * i / (cols - 1), -z]);
  for (let i = 1; i < rows; i++) edge.push([x, -z + depth * i / (rows - 1)]);
  for (let i = 1; i < cols; i++) edge.push([x - width * i / (cols - 1), z]);
  for (let i = 1; i <= rows - 1; i++) edge.push([-x, z - depth * i / (rows - 1)]);
  const position: number[] = [], vertexColor: number[] = [];
  const bands = ["#cadbe5", "#aec5d3", "#879eae", "#647e90", "#b3c9d6"].map(c => new T.Color(c));
  for (let i = 1; i < edge.length; i++) {
    const [ax, az] = edge[i - 1], [bx, bz] = edge[i];
    const a = height(ax, az), b = height(bx, bz);
    const cut = (y: number) => [y - 0.004, y - 0.10, -0.48 + (y + 0.5) * 0.43, -0.6, -0.85];
    const ha = cut(a), hb = cut(b);
    for (let j = 0; j < bands.length - 1; j++) {
      position.push(ax * scale, ha[j], az * scale, bx * scale, hb[j], bz * scale, ax * scale, ha[j + 1], az * scale,
        bx * scale, hb[j], bz * scale, bx * scale, hb[j + 1], bz * scale, ax * scale, ha[j + 1], az * scale);
      for (const shade of [j, j, j + 1, j, j + 1, j + 1]) vertexColor.push(...bands[shade].toArray());
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(vertexColor, 3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.91 }));
}

function surfaceStrip(points: Point[], width: number, offset: number, height: Height) {
  const positions: number[] = [], indices: number[] = [];
  points.forEach(([x, z], i) => {
    const [ax, az] = points[Math.max(0, i - 1)], [bx, bz] = points[Math.min(points.length - 1, i + 1)];
    const length = Math.hypot(bx - ax, bz - az) || 1;
    const dx = (bz - az) * width / (2 * length), dz = (ax - bx) * width / (2 * length);
    positions.push((x - dx) * scale, height(x - dx, z - dz) + offset, (z - dz) * scale,
      (x + dx) * scale, height(x + dx, z + dz) + offset, (z + dz) * scale);
    if (i) {
      const j = i * 2;
      indices.push(j - 2, j, j - 1, j - 1, j, j + 1);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return geometry;
}

function lineMaterial(color: string, opacity = 1) {
  return new T.MeshBasicMaterial({ color, opacity, transparent: opacity < 1, side: T.DoubleSide, depthWrite: opacity === 1 });
}

function mergeStatic(root: T.Group, scene: T.Object3D) {
  root.updateMatrixWorld(true);
  const meshes = new Map<T.Material, T.BufferGeometry[]>();
  root.traverse(object => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return;
    const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geometry.applyMatrix4(object.matrixWorld);
    const group = meshes.get(object.material) ?? [];
    group.push(geometry);
    meshes.set(object.material, group);
  });
  for (const [material, pieces] of meshes) {
    const geometry = mergeGeometries(pieces);
    if (geometry) scene.add(new T.Mesh(geometry, material));
    pieces.forEach(piece => piece.dispose());
  }
}

function batches(objects: T.Group[], target: T.Group) {
  const geometryGroups = new Map<T.BufferGeometry, Map<T.Material, {
    object: T.Group; local: T.Matrix4;
  }[]>>();
  for (const object of objects) {
    for (const part of object.children) {
      if (!(part instanceof T.Mesh) || Array.isArray(part.material)) continue;
      part.updateMatrix();
      const byMaterial = geometryGroups.get(part.geometry) ?? new Map();
      const entries = byMaterial.get(part.material) ?? [];
      entries.push({ object, local: part.matrix });
      byMaterial.set(part.material, entries);
      geometryGroups.set(part.geometry, byMaterial);
    }
  }
  const groups = [...geometryGroups.entries()].flatMap(([geometry, materials]) => [...materials].map(([material, entries]) => {
    const batch = new T.InstancedMesh(geometry, material, entries.length);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.frustumCulled = false;
    target.add(batch);
    return { batch, entries };
  }));
  const matrix = new T.Matrix4();
  return () => {
    for (const object of objects) object.updateMatrix();
    for (const { batch, entries } of groups) {
      entries.forEach(({ object, local }, i) => batch.setMatrixAt(i, matrix.multiplyMatrices(object.matrix, local)));
      batch.instanceMatrix.needsUpdate = true;
    }
  };
}

export function createScene(host: HTMLElement, resort: Resort, elevations: Float32Array,
  labels: Labels, options: SceneOptions) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);
  renderer.domElement.addEventListener("webglcontextlost", options.onContextLost);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-25, 25, 17, -17, 0.1, 160);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !options.reducedMotion;
  controls.dampingFactor = 0.13;
  controls.enablePan = false;
  controls.enableZoom = false;
  renderer.domElement.style.touchAction = "pan-y";
  controls.minPolarAngle = 0.26;
  controls.maxPolarAngle = 1.21;
  const homeTarget = new T.Vector3(-0.3, 2.8, 0.1);
  const homeDirection = new T.Vector3(41, 32, -38);
  controls.target.copy(homeTarget);
  camera.position.copy(homeTarget).add(homeDirection);
  controls.update();
  const desiredTarget = homeTarget.clone();
  let desiredZoom = 1;
  let resetCamera = false;
  const rawHeight = elevationSampler(resort, elevations);
  const zero = Math.min(...elevations) - 10;
  const height: Height = (x, z) => (rawHeight(x, z) - zero) * scale * 1.12;
  const at = ([x, z]: Point, extra = 0) => new T.Vector3(x * scale, height(x, z) + extra, z * scale);
  const light = new T.DirectionalLight("#fff3df", 2.2);
  light.position.set(-23, 42, -28);
  scene.add(new T.HemisphereLight("#e7f5ff", "#8a9eb2", 2.15), light);
  const terrain = new T.Mesh(gridGeometry(resort, height),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  scene.add(terrain, terrainBase(resort, height));

  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext("2d")!;
  const fade = ctx.createRadialGradient(64, 64, 8, 64, 64, 63);
  fade.addColorStop(0, "rgba(45,76,100,0.31)");
  fade.addColorStop(0.65, "rgba(45,76,100,0.18)");
  fade.addColorStop(1, "rgba(45,76,100,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(new T.PlaneGeometry(resort.width * scale * 1.55, resort.depth * scale * 1.55),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(1.2, -0.88, 1.5);
  scene.add(shadow);

  addTrees(scene, resort.trees, height);
  const rocks: Point[] = [];
  for (let i = 1; i < 830; i++) {
    const x = (((i * 0.618034) % 1) - 0.5) * resort.width;
    const z = (((i * 0.414214) % 1) - 0.5) * resort.depth;
    if (rawHeight(x, z) > 1850 && Math.abs(rawHeight(x + 12, z) - rawHeight(x - 12, z)) > 8) rocks.push([x, z]);
  }
  addRocks(scene, height, rocks);
  const parts = makeParts();
  const staticObjects = new T.Group();
  addLodges(staticObjects, resort, height, parts);
  const roadMaterial = lineMaterial("#9dadaa");
  for (const road of resort.roads) {
    // Clip at the model boundary, and do not draw the edge-clamped terrain outside the slab.
    let segment: Point[] = [];
    for (const point of [...trace(road, 4), [Infinity, Infinity] as Point]) {
      if (Math.abs(point[0]) < resort.width / 2 && Math.abs(point[1]) < resort.depth / 2) {
        segment.push(point);
      } else {
        if (segment.length > 1) scene.add(new T.Mesh(surfaceStrip(segment, 5, 0.027, height), roadMaterial));
        segment = [];
      }
    }
  }

  const trailGroup = new T.Group();
  const liftGroup = new T.Group();
  const personGroup = new T.Group();
  const pisteProps = new T.Group(), liftProps = new T.Group();
  scene.add(trailGroup, liftGroup, personGroup);
  const byId = new Map<number, { halo: T.Mesh; track: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>; points: Point[] }>();
  const runs = resort.trails.map(trail => {
    const points = trace(trail.points, 4);
    const grade = colors[gradeOf(trail.grade)];
    const halo = new T.Mesh(surfaceStrip(points, 18, 0.041, height), lineMaterial("#ffffff"));
    const track = new T.Mesh(surfaceStrip(points, 10, 0.062, height), lineMaterial(grade));
    track.userData.trail = trail.id;
    byId.set(trail.id, { halo, track, points });
    trailGroup.add(halo, track);
    const [x, z] = points[Math.min(3, points.length - 1)];
    if (trail.name) pisteProps.add(trailSign(parts, at([x + 9, z]), grade));
    return { trail, points };
  });
  const persons: { object: T.Group; curve: T.Curve<T.Vector3>; seconds: number; phase: number; length: number }[] = [];
  runs.filter(({ trail }) => trail.length > 160 && trail.top - trail.bottom > 35 && trail.name && trail.name !== "Snowpark")
    .forEach(({ trail, points }, i) => {
      const course = new T.CurvePath<T.Vector3>();
      for (let j = 1; j < points.length; j++) {
        course.add(new T.LineCurve3(at(points[j - 1]), at(points[j])));
      }
      // Linear samples preserve the centerline. This cumulative table supports constant-speed animation.
      const vertices = [course.curves[0].getPoint(0), ...course.curves.map(segment => segment.getPoint(1))];
      const distances = [0];
      vertices.slice(1).forEach((p, j) => distances.push(distances[j] + p.distanceTo(vertices[j])));
      const curve = new class extends T.Curve<T.Vector3> {
        constructor() { super(); }
        getPoint(t: number, target = new T.Vector3()) {
          const distance = Math.min(1, Math.max(0, t)) * distances[distances.length - 1];
          let lo = 0, hi = distances.length - 1;
          while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (distances[mid] < distance) lo = mid;
            else hi = mid;
          }
          return target.copy(vertices[lo]).lerp(vertices[hi], (distance - distances[lo]) / (distances[hi] - distances[lo] || 1));
        }
      }();
      const copies = trail.length > 525 ? 3 : 1;
      for (let j = 0; j < copies; j++) {
        const object = skier(parts, ["#e06d4b", "#287b9a", "#c5a131", "#a64f62"][(i + j) % 4]);
        persons.push({ object, curve, seconds: trail.length / (9 + i % 5), phase: (i * 0.369 + j / copies) % 1,
          length: distances[distances.length - 1] });
      }
      if (trail.id === 294195290) {
        for (let j = 0; j < 12; j++) {
          const t = 0.24 + j * 0.059;
          const p = curve.getPoint(t), tangent = curve.getTangent(t);
          const spacing = (j % 2 ? -1 : 1) * 0.09;
          pisteProps.add(raceGate(parts, (p.x + tangent.z * spacing) / scale,
            (p.z - tangent.x * spacing) / scale, height, Math.atan2(tangent.x, tangent.z),
            j % 2 ? "#327fb5" : "#cc4a50"));
        }
        const finish = curve.getPoint(0.965), direction = curve.getTangent(0.965);
        pisteProps.add(raceGate(parts, finish.x / scale, finish.z / scale, height,
          Math.atan2(direction.x, direction.z), "#b94550", true));
      }
    });

  const seats: { object: T.Group; cable: T.CatmullRomCurve3; phase: number; period: number; direction: number }[] = [];
  const cableMaterial = new T.MeshBasicMaterial({ color: "#415967" });
  for (const lift of resort.lifts) {
    const hasChair = lift.kind === "chair_lift";
    const heightAbove = hasChair ? 0.295 : 0.14;
    const points = lift.points;
    const start = at(points[0]), end = at(points[points.length - 1]);
    const heading = Math.atan2(end.x - start.x, end.z - start.z);
    if (lift.kind === "magic_carpet") {
      liftGroup.add(new T.Mesh(surfaceStrip(trace(points, 3), 5, 0.032, height), lineMaterial("#586d77")));
      continue;
    }
    liftProps.add(liftStation(parts, start, heading), liftStation(parts, end, heading + Math.PI));
    for (const point of lift.pylons) liftProps.add(liftTower(parts, at(point), heightAbove, heading));
    const pylons = new Set(lift.pylons.map(([x, z]) => `${x},${z}`));
    const routes: T.Vector3[] = [at(points[0], heightAbove)];
    // The mapped line sets horizontal position. Sag is illustrative and clamped above the DEM.
    const spine = trace(points, 12);
    const distances = [0];
    spine.slice(1).forEach((p, i) => distances.push(distances[i] + Math.hypot(p[0] - spine[i][0], p[1] - spine[i][1])));
    const anchors = [0, ...spine.map(([x, z], i) => pylons.has(`${x},${z}`) ? i : -1).filter(i => i > 0 && i < spine.length - 1), spine.length - 1];
    let anchor = 1;
    for (let j = 1; j < spine.length; j++) {
      if (j > anchors[anchor]) anchor++;
      const a = anchors[anchor - 1], b = anchors[anchor];
      const t = (distances[j] - distances[a]) / (distances[b] - distances[a] || 1);
      const highWire = at(spine[a], heightAbove).y * (1 - t) + at(spine[b], heightAbove).y * t;
      const sag = Math.min(0.11, (distances[b] - distances[a]) * 0.0007) * 4 * t * (1 - t);
      const p = at(spine[j], hasChair ? 0.21 : 0.06);
      p.y = Math.max(p.y, highWire - sag);
      routes.push(p);
    }
    for (const direction of [-1, 1]) {
      const side = hasChair ? 0.102 : 0.033;
      const cable = new T.CatmullRomCurve3(routes.map(p => p.clone().add(new T.Vector3(
        Math.cos(heading) * side * direction, 0, -Math.sin(heading) * side * direction))), false, "centripetal");
      cable.arcLengthDivisions = Math.max(200, routes.length * 3);
      const length = cable.getLength() / scale;
      liftGroup.add(new T.Mesh(new T.TubeGeometry(cable, Math.min(420, routes.length * 2), hasChair ? 0.009 : 0.006, 4), cableMaterial));
      if (hasChair) {
        const count = Math.max(4, Math.round(length / 64));
        for (let i = 0; i < count; i++) {
          const object = chair(parts);
          seats.push({ object, cable, phase: (i + (direction === -1 ? 0.5 : 0)) / count,
            period: length / 5.1, direction });
        }
      }
    }
  }
  mergeStatic(staticObjects, scene);
  mergeStatic(pisteProps, trailGroup);
  mergeStatic(liftProps, liftGroup);
  const updateSeats = batches(seats.map(seat => seat.object), liftGroup);
  const updatePersons = batches(persons.map(person => person.object), personGroup);

  const snowCount = 270;
  const flakes = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    flakes[i * 3] = (((i * 0.381966) % 1) - 0.5) * 56;
    flakes[i * 3 + 1] = ((i * 0.73205) % 1) * 22;
    flakes[i * 3 + 2] = (((i * 0.414214) % 1) - 0.5) * 49;
  }
  const snowfall = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(flakes, 3)),
    new T.PointsMaterial({ color: "#ffffff", size: 0.09, transparent: true, opacity: 0.72, depthWrite: false }));
  snowfall.frustumCulled = false;
  snowfall.visible = false;
  scene.add(snowfall);
  let selected: number | null = null;
  let shownTrails = true;
  let playing = !options.reducedMotion;
  let dirty = true;
  let time = 0;
  let frame = 0;
  let last = 0;
  let visible = true;
  let viewportWidth = 1, viewportHeight = 1;
  const apartment = options.apartment && [
    (options.apartment.lng - resort.origin[1]) * resort.metres[0],
    (resort.origin[0] - options.apartment.lat) * resort.metres[1],
  ] as Point | undefined;
  const inside = apartment && Math.abs(apartment[0]) < resort.width / 2 && Math.abs(apartment[1]) < resort.depth / 2;
  const labelPoints = {
    summit: at(resort.summit.point, 0.12),
    village: at(resort.village, 0.18),
    apartment: inside ? at(apartment, 0.27) : null,
  };
  const projected = new T.Vector3();
  const position = new T.Vector3();
  const heading = new T.Vector3();
  const rotatePoint = new T.Vector3();
  const selectedMeshes = () => [...byId.values()].map(track => track.track);
  const raycaster = new T.Raycaster();
  const mouse = new T.Vector2();
  let down: Point = [0, 0];
  function pointerDown(event: PointerEvent) { down = [event.clientX, event.clientY]; }
  function pointerUp(event: PointerEvent) {
    if (!shownTrails || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 5) return;
    const rect = host.getBoundingClientRect();
    mouse.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(mouse, camera);
    const hit = raycaster.intersectObjects(selectedMeshes())[0];
    const ground = raycaster.intersectObject(terrain)[0];
    if (hit && (!ground || hit.distance <= ground.distance + 0.03)) {
      options.selectTrail(hit.object.userData.trail as number);
    }
  }
  renderer.domElement.addEventListener("pointerdown", pointerDown);
  renderer.domElement.addEventListener("pointerup", pointerUp);
  controls.addEventListener("start", () => { resetCamera = false; });
  controls.addEventListener("change", () => { dirty = true; });

  const resize = new ResizeObserver(() => {
    viewportWidth = Math.max(1, host.clientWidth);
    viewportHeight = Math.max(1, host.clientHeight);
    const aspect = viewportWidth / viewportHeight;
    const vertical = Math.max(39, 65 / aspect);
    camera.left = -vertical * aspect / 2;
    camera.right = vertical * aspect / 2;
    camera.top = vertical / 2;
    camera.bottom = -vertical / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(viewportWidth, viewportHeight);
    dirty = true;
  });
  resize.observe(host);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    dirty = true;
  });
  visibility.observe(host);

  function render(now: number) {
    frame = requestAnimationFrame(render);
    if (last && now - last < 1000 / 33) return;
    const delta = last ? Math.min(0.10, (now - last) / 1000) : 0;
    last = now;
    if (!visible || document.hidden) return;
    const blend = options.reducedMotion ? 1 : 1 - Math.exp(-delta * 5.3);
    rotatePoint.copy(controls.target);
    controls.target.lerp(desiredTarget, blend);
    camera.position.add(controls.target).sub(rotatePoint);
    if (resetCamera) {
      rotatePoint.copy(controls.target).add(homeDirection);
      camera.position.lerp(rotatePoint, blend);
      if (camera.position.distanceToSquared(rotatePoint) < 0.0001) resetCamera = false;
    }
    if (Math.abs(camera.zoom - desiredZoom) > 0.0001) {
      camera.zoom = T.MathUtils.lerp(camera.zoom, desiredZoom, blend);
      camera.updateProjectionMatrix();
    }
    controls.update();
    if (!dirty && !playing && !resetCamera) return;
    if (playing) time += delta;
    for (const seat of seats) {
      const progress = (time / seat.period + seat.phase) % 1;
      const t = seat.direction === 1 ? progress : 1 - progress;
      seat.cable.getPointAt(t, seat.object.position);
      seat.cable.getTangentAt(t, heading);
      seat.object.rotation.set(0, Math.atan2(heading.x, heading.z) + (seat.direction === 1 ? Math.PI : 0),
        Math.sin(time * 1.7 + seat.phase * 30) * 0.086, "YXZ");
    }
    for (const person of persons) {
      const t = (time / person.seconds + person.phase) % 1;
      person.curve.getPoint(t, position);
      person.curve.getPoint(Math.max(0, t - 0.008), heading);
      person.curve.getPoint(Math.min(1, t + 0.008), rotatePoint);
      heading.subVectors(rotatePoint, heading).normalize();
      const wave = t * person.length * 18;
      const carve = Math.sin(wave) * 0.058;
      const x = position.x + heading.z * carve, z = position.z - heading.x * carve;
      person.object.position.set(x, height(x / scale, z / scale) + 0.024, z);
      person.object.rotation.set(-heading.y * 0.7, Math.atan2(-heading.x, -heading.z) + Math.cos(wave) * 0.4,
        -Math.sin(wave) * 0.39, "YXZ");
    }
    updatePersons();
    updateSeats();
    if (playing && snowfall.visible) {
      for (let i = 0; i < snowCount; i++) {
        flakes[i * 3] += delta * 0.14;
        flakes[i * 3 + 1] -= delta * (0.31 + (i % 5) * 0.065);
        if (flakes[i * 3] > 28) flakes[i * 3] -= 56;
        if (flakes[i * 3 + 1] < 0) flakes[i * 3 + 1] += 22;
      }
      snowfall.geometry.attributes.position.needsUpdate = true;
    }
    camera.updateMatrixWorld();
    for (const key of Object.keys(labelPoints) as (keyof Labels)[]) {
      const label = labels[key], point = labelPoints[key];
      if (!label || !point) continue;
      projected.copy(point).project(camera);
      label.style.visibility = Math.abs(projected.x) > 0.94 || Math.abs(projected.y) > 0.87 ? "hidden" : "visible";
      label.style.left = `${(projected.x + 1) * 50}%`;
      label.style.top = `${(1 - projected.y) * 50}%`;
    }
    renderer.render(scene, camera);
    dirty = false;
  }
  frame = requestAnimationFrame(render);

  return {
    select(id: number | null, focus: boolean) {
      dirty = true;
      selected = id;
      for (const [key, { track, halo }] of byId) {
        const dim = selected !== null && key !== selected;
        track.material.transparent = dim;
        track.material.opacity = dim ? 0.24 : 1;
        track.material.depthWrite = !dim;
        halo.visible = !dim;
        track.renderOrder = key === selected ? 2 : 0;
      }
      const route = id === null ? null : byId.get(id);
      if (focus && route) {
        const center = at(route.points[Math.floor(route.points.length / 2)]);
        desiredTarget.copy(homeTarget).lerp(center, 0.86);
        desiredZoom = 1.75;
      }
    },
    zoom(amount: number) { dirty = true; desiredZoom = T.MathUtils.clamp(desiredZoom * amount, 0.78, 3.8); },
    orbit(azimuth: number, polar = 0) {
      const delta = camera.position.clone().sub(controls.target);
      const spherical = new T.Spherical().setFromVector3(delta);
      spherical.theta += azimuth;
      spherical.phi = T.MathUtils.clamp(spherical.phi + polar, controls.minPolarAngle, controls.maxPolarAngle);
      delta.setFromSpherical(spherical);
      camera.position.copy(controls.target).add(delta);
      controls.update();
    },
    reset() { dirty = true; desiredZoom = 1; desiredTarget.copy(homeTarget); resetCamera = true; },
    trails(show: boolean) { dirty = true; shownTrails = show; trailGroup.visible = show; },
    lifts(show: boolean) { dirty = true; liftGroup.visible = show; },
    snow(show: boolean) { dirty = true; snowfall.visible = show; },
    play(value: boolean) { dirty = true; playing = value; },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", options.onContextLost);
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      const geometries = new Set<T.BufferGeometry>();
      const materials = new Set<T.Material>();
      for (const item of Object.values(parts)) if (item instanceof T.BufferGeometry) geometries.add(item);
      scene.traverse(object => {
        if (object instanceof T.InstancedMesh) object.dispose();
        if (object instanceof T.Mesh || object instanceof T.Points) {
          geometries.add(object.geometry);
          for (const material of [object.material].flat()) materials.add(material);
        }
      });
      geometries.forEach(g => g.dispose());
      materials.forEach(m => {
        if (m instanceof T.MeshBasicMaterial) m.map?.dispose();
        m.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
export type SceneHandle = ReturnType<typeof createScene>;
