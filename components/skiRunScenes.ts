/**
 * Scenes for the ski-run section. Every number is in the picture's own pixels,
 * so the trail, Medo and whatever he passes behind line up with the picture at any screen size.
 */

export type Pt = readonly [number, number];

/** Something in the picture he can pass behind: drawn over him while he is further away than its ground line. */
export type Occluder = { polys: Pt[][]; groundY: number };

export type SkiScene = {
  src: string;
  /** Picture size in pixels. */
  w: number;
  h: number;
  /** Horizontal focus when the picture is cropped to fill the screen (0 = left edge, 1 = right edge). */
  focusX: number;
  /** The racing line, top to bottom. Turned into a smooth curve. */
  track: Pt[];
  /** Racer height in picture pixels at a given ground y (bigger = closer). */
  racerHeight: (y: number) => number;
  /** The last gate and the finish arch. */
  occluders: Occluder[];
  /** Ground line of the finish: crossing it starts the slow run-out. */
  finishY: number;
  /** Share of the scroll at which he crosses the finish; the rest is a slow run-out. */
  finishAt: number;
  /** Where he stands when the visitor prefers reduced motion (index into the track). */
  restAt: number;
  /** He grows extra after the last gate (up to afterGate at the finish) and again in the run-out (up to afterFinish at endY). */
  grow: { gateY: number; finishY: number; endY: number; afterGate: number; afterFinish: number };
};

/** A gate: a panel between two thin poles with a little cone at the foot. */
const gate = (x1: number, x2: number, top: number, panelTop: number, panelBottom: number, ground: number, pole: number): Occluder => ({
  groundY: ground,
  polys: [
    [
      [x1 - 1, panelTop],
      [x2 + 1, panelTop],
      [x2 + 1, panelBottom],
      [x1 - 1, panelBottom],
    ],
    [
      [x1 - 1, top],
      [x1 + pole, top],
      [x1 + pole + 1, ground],
      [x1 - 2, ground],
    ],
    [
      [x2 - pole, top],
      [x2 + 1, top],
      [x2 + 2, ground],
      [x2 - pole - 1, ground],
    ],
  ],
});

/** "Skijaška staza": giant slalom down Bjelašnica with the CILJ finish arch (desktop, 1763×892). */
const desktop: SkiScene = {
  src: "/images/ski-run.webp",
  w: 1763,
  h: 892,
  focusX: 0.4,
  track: [
    [612, 358], // start, upper piste
    [590, 392], // right of the first red gate
    [561, 414], // right of the second red gate
    [616, 452], // left of the blue gate
    [727, 494], // inside of the red gate on the right
    [624, 553], // right of the blue gate
    [552, 615], // right of the red gate on the left
    [640, 648], // over the top of the bottom blue gate
    [737, 694], // behind the last red gate
    [795, 738],
    [950, 768],
    [1090, 773],
    [1170, 773], // behind the left pillar of the finish arch
    [1272, 794], // across the finish line
    [1330, 830], // slows down…
    [1302, 850], // …and swerves a little to the left, where he stays
  ],
  // Calibrated on the gates: poles ≈20 px tall at y 388 and ≈75 px at y 730. A racer is ≈0.6 of a pole.
  racerHeight: (y) => Math.max(14, 0.6 * (20 + 0.161 * (y - 388))),
  occluders: [
    gate(722, 751, 650, 658, 680, 711, 4),
    {
      groundY: 792,
      polys: [
        // left pillar + its padded base
        [
          [1157, 716],
          [1184, 716],
          [1184, 752],
          [1185, 754],
          [1185, 795],
          [1156, 795],
          [1156, 754],
          [1157, 752],
        ],
        // right pillar + base
        [
          [1358, 716],
          [1385, 716],
          [1385, 750],
          [1387, 752],
          [1387, 790],
          [1358, 790],
        ],
        // CILJ banner with its snowy top
        [
          [1158, 690],
          [1180, 683],
          [1270, 679],
          [1362, 683],
          [1384, 690],
          [1384, 722],
          [1158, 722],
        ],
      ],
    },
  ],
  finishY: 792,
  finishAt: 0.88,
  restAt: 6,
  grow: { gateY: 711, finishY: 792, endY: 850, afterGate: 1.4, afterFinish: 1.9 },
};

/** "Skijaška staza mobile": the same course drawn for portrait phones (1024×1536). */
const mobile: SkiScene = {
  src: "/images/ski-run-mobile.webp",
  w: 1024,
  h: 1536,
  focusX: 0.55,
  track: [
    [292, 660], // start, upper piste
    [268, 684], // right of the first red gate
    [324, 722], // left of the blue gate
    [425, 775], // inside of the red gate on the right
    [326, 846], // right of the blue gate
    [272, 905], // right of the red gate on the left
    [330, 985], // over the top of the bottom blue gate
    [418, 1050], // behind the last red gate
    [470, 1100],
    [560, 1150],
    [606, 1160], // behind the left pillar of the finish arch
    [712, 1183], // across the finish line
    [765, 1238], // slows down…
    [736, 1266], // …and swerves a little to the left, where he stays
  ],
  // Calibrated on the gates: poles ≈25 px tall at y 732 and ≈80 px at y 1105. A racer is ≈0.6 of a pole.
  racerHeight: (y) => Math.max(14, 0.6 * (25 + 0.1475 * (y - 732))),
  occluders: [
    gate(404, 434, 1000, 1009, 1033, 1069, 4),
    {
      groundY: 1180,
      polys: [
        [
          [592, 1097],
          [621, 1097],
          [621, 1133],
          [623, 1135],
          [623, 1182],
          [590, 1182],
          [590, 1135],
          [592, 1133],
        ],
        [
          [802, 1097],
          [828, 1097],
          [828, 1132],
          [832, 1134],
          [832, 1177],
          [805, 1177],
          [805, 1134],
          [802, 1132],
        ],
        [
          [595, 1062],
          [620, 1056],
          [711, 1052],
          [805, 1056],
          [827, 1062],
          [827, 1098],
          [595, 1098],
        ],
      ],
    },
  ],
  finishY: 1180,
  finishAt: 0.88,
  restAt: 5,
  grow: { gateY: 1069, finishY: 1180, endY: 1266, afterGate: 1.4, afterFinish: 1.9 },
};

export const skiScenes = { desktop, mobile } as const;
export type SceneKey = keyof typeof skiScenes;
