import { entrance } from "./Entrance";
import { Geometry, Point, iron, ivory, timber } from "./Geometry";
import { block } from "./Layout";
import { paint } from "./Paint";
import { brokenChair, rubble } from "./Ruin";

const beige = 0xbab19a,
  black = 0x121819,
  teal = 0x365958;

function workstation(g: Geometry, x: number, z: number, studio: boolean) {
  const y = 2.79;
  g.box([x, y - 0.047, z], [2.73, 0.094, 1.08], timber, 5);
  block(x, z, 2.74, 1.09);
  for (const i of [-1, 1]) {
    g.box([x + 1.23 * i, 2.39, z], [0.063, 0.78, 0.98], teal, 4);
    g.box([x + 0.85 * i, 2.68, z + 0.15], [0.55, 0.16, 0.68], 0x886344, 5);
    g.box([x + 0.85 * i, 2.68, z + 0.498], [0.23, 0.038, 0.037], iron, 4);
  }
  // Beige CRT case, recessed screen, stand, ventilation, indicator and fracture.
  const shell = studio ? 0x404846 : beige;
  g.box([x, y + 0.047, z - 0.14], [0.41, 0.092, 0.32], shell);
  g.box([x, y + 0.33, z - 0.255], [0.46, 0.412, 0.45], shell);
  g.box([x, y + 0.351, z - 0.024], [0.64, 0.54, 0.238], shell);
  g.box([x, y + 0.374, z + 0.101], [0.55, 0.4, 0.017], black);
  g.box([x, y + 0.375, z + 0.113], [0.51, 0.366, 0.01], 0x243336, 0);
  for (let k = 0; k < 11; k++)
    g.box(
      [x + 0.232, y + 0.34, z - 0.186 - k * 0.022],
      [0.007, 0.138, 0.007],
      black,
    );
  for (let k = 0; k < 4; k++)
    g.box(
      [x + 0.136 + k * 0.039, y + 0.13, z + 0.106],
      [0.022, 0.019, 0.015],
      black,
    );
  for (let i = 0; i < 6; i++) {
    const a = i * 1.09;
    g.pipe(
      [
        [x + 0.105, y + 0.334, z + 0.121],
        [
          x + 0.105 + 0.077 * Math.sin(a),
          y + 0.334 + 0.055 * Math.cos(a),
          z + 0.121,
        ],
        [
          x + 0.104 + 0.14 * Math.sin(a - 0.17),
          y + 0.334 + 0.129 * Math.cos(a + 0.17),
          z + 0.121,
        ],
      ],
      0.0027,
      0x90a299,
      6,
    );
  }
  g.box([x, y + 0.019, z + 0.34], [0.55, 0.038, 0.181], shell);
  for (let row = 0; row < 5; row++)
    for (let key = 0; key < 16; key++) {
      if (g.random() < 0.061) continue;
      g.box(
        [x + (key - 7.5) * 0.032, y + 0.045, z + 0.278 + row * 0.031],
        [0.026, 0.018, 0.023],
        studio ? 0x181b1e : 0x817b69,
      );
    }
  const tx = x + 0.69;
  g.box([tx, y + 0.292, z - 0.16], [0.288, 0.58, 0.601], shell);
  for (const k of [0, 1, 2])
    g.box([tx, y + 0.51 - 0.059 * k, z + 0.144], [0.238, 0.039, 0.015], black);
  for (let i = 0; i < 7; i++)
    g.box([tx, y + 0.07 + 0.022 * i, z + 0.144], [0.203, 0.009, 0.015], iron);
  for (const dx of [0.42, -0.34])
    g.pipe(
      [
        [x + dx, y + 0.105, z - 0.23],
        [x + dx, y + 0.012, z + 0.24],
        [x + dx * 1.8, y + 0.01, z + 0.55],
        [x + dx * 1.91, 2.33, z + 0.66],
        [x + dx * 1.45, 2.012, z + 0.77],
        [x + dx * 1.31, 2.012, z + 1.35],
      ],
      0.011,
      black,
      6,
    );
  if (studio) {
    g.box([x - 0.84, y + 0.047, z + 0.07], [0.83, 0.092, 0.78], 0x222e36);
    for (let i = 0; i < 10; i++) {
      const px = x - 1.17 + i * 0.074;
      g.box([px, y + 0.098, z + 0.224], [0.015, 0.01, 0.34], black);
      g.box(
        [px, y + 0.122, z + 0.104 + g.random() * 0.224],
        [0.045, 0.043, 0.05],
        i % 4 ? ivory : 0xb73a27,
      );
      for (let j = 0; j < 3; j++)
        g.rod(
          [px, y + 0.093, z - 0.066 - j * 0.089],
          [px, y + 0.15, z - 0.066 - j * 0.089],
          0.023,
          j ? teal : 0xe36632,
          6,
        );
    }
    g.rod([x - 0.45, y, z - 0.22], [x - 0.45, y + 0.67, z - 0.22], 0.021);
    g.rod(
      [x - 0.45, y + 0.67, z - 0.22],
      [x - 0.53, y + 0.63, z + 0.36],
      0.017,
    );
    g.rod(
      [x - 0.53, y + 0.63, z + 0.36],
      [x - 0.545, y + 0.61, z + 0.53],
      0.048,
      black,
      6,
    );
  } else {
    for (let i = 0; i < 9; i++)
      g.box(
        [x - 0.83, y + 0.013 + i * 0.036, z + 0.06],
        [0.47, 0.031, 0.315],
        i % 3 ? 0xaa905c : teal,
        6,
        g.random() * 0.2,
      );
  }
}
function cabinet(g: Geometry, x: number, z: number, studio: boolean) {
  block(x, z, 1.77, 0.7);
  for (let i = -1; i <= 1; i++) {
    const px = x + i * 0.569;
    g.box([px, 3, z], [0.55, 2, 0.64], studio ? black : teal, 4);
    if (studio) {
      for (let j = 0; j < 9; j++) {
        g.box(
          [px, 2.14 + j * 0.205, z + 0.336],
          [0.504, 0.173, 0.052],
          j % 3 ? 0x394140 : beige,
          4,
        );
        g.box(
          [px - 0.11, 2.14 + j * 0.205, z + 0.368],
          [0.176, 0.066, 0.017],
          black,
        );
        for (let k = 0; k < 3; k++)
          g.rod(
            [px + 0.052 + k * 0.067, 2.14 + j * 0.205, z + 0.368],
            [px + 0.052 + k * 0.067, 2.14 + j * 0.205, z + 0.399],
            0.019,
            iron,
            6,
          );
      }
    } else {
      g.box([px, 3, z + 0.326], [0.51, 1.92, 0.018], black);
      for (let j = 1; j <= 5; j++)
        g.box([px, 2 + j * 0.32, z + 0.356], [0.507, 0.031, 0.093], teal);
      const a = i === 1 ? -0.88 : -0.035;
      g.box(
        [px - 0.248 + Math.cos(a) * 0.25, 3, z + 0.38 - Math.sin(a) * 0.25],
        [0.505, 1.94, 0.035],
        0x648580,
        4,
        a,
      );
      if (i !== 1)
        for (let j = 0; j < 5; j++)
          g.box(
            [px, 3.73 - 0.053 * j, z + 0.411],
            [0.286, 0.02, 0.039],
            iron,
            4,
          );
    }
  }
}

function room(g: Geometry, s: number) {
  const studio = s > 0;
  const x = s * 7.5;
  const plaster = studio ? 0x867366 : 0xa69b7f;
  // Half-height plaster, sash opening and a solid lintel on two exterior faces.
  for (const [y, h] of [
    [2.57, 1.14],
    [5.45, 0.96],
  ]) {
    g.box([x, y, -24], [7.09, h, 0.29], plaster, 1);
    g.box([11 * s, y, -20], [0.31, h, 8], plaster, 1);
  }
  for (const u of [-1, 1]) {
    g.box([x + u * 2.78, 4.05, -24], [1.46, 1.85, 0.29], plaster, 1);
    g.box([s * 11, 4.05, -20 + u * 2.9], [0.31, 1.85, 2.2], plaster, 1);
  }
  for (let k = -2; k <= 2; k++) {
    g.box([x + k * 1.02, 4.05, -24], [0.065, 1.89, 0.17], iron, 4);
    g.box([s * 11, 4.05, -20 + 0.91 * k], [0.18, 1.88, 0.061], iron, 4);
  }
  g.box([x, 4.11, -24], [4.19, 0.061, 0.17], iron, 4);
  g.box([s * 11, 4.11, -20], [0.21, 0.065, 3.74], iron, 4);
  for (const [i, y] of [
    [1, 3.55],
    [-1, 3.82],
    [1, 4.53],
  ]) {
    g.box(
      [x + s * 0.84, y, -23.8],
      [2.59, 0.195, 0.067],
      timber,
      5,
      0,
      0.13 * i,
    );
  }
  for (const t of [-1, 1]) {
    g.box([4 * s, 3.86, -20 + t * 2.585], [0.2, 3.72, 2.83], plaster, 1);
    g.box(
      [4 * s, 2.6, -20 + t * 2.585],
      [0.222, 1.2, 2.83],
      studio ? 0x6c3227 : 0x335458,
      1,
    );
    g.box([s * 8.15 + t * 0.86, 3.3, -16], [0.093, 2.64, 0.46], teal, 4);
    g.box([4 * s, 3.255, -20 + t * 1.144], [0.28, 2.51, 0.093], teal, 4);
  }
  g.box([4 * s, 5.12, -20], [0.2, 1.32, 2.4], plaster, 1);
  g.box([s * 8.15, 4.59, -16], [1.83, 0.11, 0.5], teal, 4);
  paint(g, studio ? 4 : 3, [s * 8.15, 4.995, -15.77], 1.57, 0.61);
  paint(g, 5, [4.13 * s, 4.93, -20], 1.49, 0.45, (s * Math.PI) / 2);
  workstation(g, s * 6.59, -22.46, studio);
  cabinet(g, 9.59 * s, -23.35, studio);
  brokenChair(g, 6.31 * s, 2, -21.27, studio ? -0.36 : 0.38);
  brokenChair(g, 5.53 * s, 2, -17.46, 1.39);
  g.box([s * 9.98, 2.297, -17.44], [0.636, 0.57, 1.98], teal, 4, 0, 0.075);
  block(s * 9.98, -17.44, 0.68, 2);
  for (let j = 0; j < 4; j++)
    g.box(
      [9.96 * s, 2.58, -18 + j * 0.44],
      [0.61, 0.09, 0.4],
      timber,
      5,
      j === 1 ? 0.48 : 0,
    );
  // Torn acoustic panels, conduit and a detached fluorescent light.
  for (let k = -2; k <= 2; k++)
    g.box([x, 5.58, -20 + k * 1.48], [7, 0.19, 0.095], iron);
  g.rod([x - 0.8, 5.61, -20], [x - 0.8, 5.09, -20], 0.011);
  g.rod([x + 0.8, 5.61, -20], [x + 0.8, 4.7, -20], 0.011);
  g.box([x, 4.88, -20], [2, 0.11, 0.29], ivory, 4, 0, -0.245);
  g.rod([x - 0.83, 5.003, -20], [x + 0.84, 4.59, -20], 0.031, 0xd9ded2, 6);
  for (let i = 0; i < 37; i++) {
    const px = x + g.random() * 5.7 - 2.85,
      z = -17 - g.random() * 5.9;
    g.box(
      [px, 2.006 + i * 0.00047, z],
      [0.205, 0.004, 0.288],
      i % 3 ? 0xc2b599 : ivory,
      6,
      g.random() * 6,
    );
    rubble(g, px + 0.26, 2, z, 0.03 + 0.125 * g.random());
  }
  paint(g, 2, [s * 5.58, 3.69, -16.22], 2.67, 1.52, Math.PI);
}
export function annex() {
  const g = new Geometry(382);
  g.box([0, 1.86, -20], [22, 0.28, 8.24], 0x8f8674, 1);
  g.box([0, 5.92, -20], [22.75, 0.46, 8.55], 0x5d5345, 1);
  for (const s of [-1, 1]) {
    room(g, s);
    g.box([s * 2.75, 3.827, -24], [2.5, 3.654, 0.31], 0x987f66, 1);
    g.box([s * 1.5, 3.38, -24], [0.174, 2.76, 0.48], teal, 4);
    g.box([s * 2.77, 2.58, -24.166], [2.45, 1.16, 0.07], 0x55665a, 1);
    for (let i = 0; i < 3; i++)
      g.box(
        [s * 2.86, 2.32 + i * 0.17, -22.34],
        [1.34, 0.137, 1.07],
        timber,
        5,
        0.06 * i,
      );
    block(s * 2.86, -22.34, 1.34, 1.12);
    g.box([s * 2.82, 2.68, -17.36], [1.54, 1.36, 0.75], teal, 4);
    block(s * 2.82, -17.36, 1.54, 0.8);
    paint(
      g,
      s < 0 ? 3 : 4,
      [s * 3.87, 4.93, -20],
      1.57,
      0.59,
      (-s * Math.PI) / 2,
    );
  }
  g.box([0, 5.22, -24], [3, 0.98, 0.31], 0x736450, 1);
  paint(g, 5, [0, 5.18, -23.82], 2.08, 0.57);
  paint(g, 6, [0, 5.2, -24.18], 2.85, 0.75, Math.PI);
  paint(g, 7, [0, 4.81, -15.775], 2.35, 0.63);
  paint(g, 1, [0, 3.72, -16.225], 3.94, 2.21, Math.PI);
  // Murals follow the concrete faces, leaving the original tile relief visible.
  paint(g, 0, [0.2, 5.26, 15.779], 9.38, 4.62, Math.PI);
  paint(g, 1, [-6.91, 4.11, 15.778], 4.91, 2.29, Math.PI);
  paint(g, 2, [7.13, 4.27, 15.78], 4.53, 2.19, Math.PI);
  paint(g, 0, [-4.79, 3.73, -15.78], 4.48, 2.28);
  paint(g, 1, [4.69, 3.74, -15.78], 4.4, 2.34);
  for (const s of [-1, 1]) {
    for (const z of [-14, -6, 2, 10]) {
      paint(
        g,
        z === 2 ? 0 : z === -6 ? 1 : 2,
        [s * 10.58, 2.87, z],
        3.19,
        1.48,
        (-s * Math.PI) / 2,
      );
    }
  }
  entrance(g);
  return g.finish();
}
