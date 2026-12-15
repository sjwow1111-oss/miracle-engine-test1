import * as T from "three";
import { Geometry, Point, chrome, iron, ivory, red, timber } from "./Geometry";
import { hall, ivy } from "./Hall";

function buoy(g: Geometry, at: Point, flat = false) {
  for (let i = 0; i < 8; i++) {
    const band = i % 2 === 0;
    const part = new T.TorusGeometry(
      0.353,
      0.093,
      10,
      band ? 5 : 15,
      band ? 0.36 : Math.PI / 2 - 0.36,
    ).rotateZ((Math.floor(i / 2) * Math.PI) / 2 + (band ? 0 : 0.36) + 0.26);
    if (flat) part.rotateX(-Math.PI / 2);
    else part.rotateY(Math.PI / 2);
    g.add(part, at, band ? ivory : red, 6, 0.42);
  }
}

function station(g: Geometry, z: number) {
  const x = -8.32;
  for (const s of [-1, 1]) {
    const side = z + s * 0.54;
    g.rod([x + 0.82, 2, side], [x + 0.38, 4.43, side], 0.044, chrome);
    g.rod([x - 0.72, 2, side], [x - 0.49, 4.43, side], 0.044, chrome);
    g.rod([x - 0.66, 2.35, side], [x + 0.5, 3.83, side], 0.032);
    g.rod([x + 0.39, 4.41, side], [x - 0.49, 4.41, side], 0.042);
    g.rod([x - 0.49, 4.4, side], [x - 0.49, 5.43, side], 0.028);
  }
  for (let i = 1; i <= 6; i++)
    g.box(
      [x + 0.82 - 0.06 * i, 2 + 0.314 * i, z],
      [0.19, 0.07, 1.16],
      timber,
      5,
    );
  for (let i = 0; i < 4; i++)
    g.box([x - 0.4 + i * 0.205, 3.93, z], [0.196, 0.085, 1.18], timber, 5);
  for (let i = 0; i < 3; i++)
    g.box([x - 0.48, 4.12 + i * 0.17, z], [0.09, 0.145, 1.16], timber, 5);
  g.rod([x - 0.49, 5.38, z - 0.54], [x - 0.49, 5.38, z + 0.54], 0.03);
  for (let i = -3; i <= 3; i++)
    g.box(
      [x, 5.33, z + i * 0.19],
      [1.48, 0.055, 0.19],
      i % 2 ? 0xb74326 : ivory,
      6,
      0,
      -0.09,
    );
  // A loop over the upper rung holds the ring clear of the steps.
  g.pipe(
    [
      [x + 0.46, 3.56, z],
      [x + 0.51, 3.65, z],
      [x + 0.85, 3.65, z],
      [x + 0.95, 3.53, z],
      [x + 0.85, 3.4, z],
      [x + 0.46, 3.56, z],
    ],
    0.018,
    0x735033,
    5,
  );
  buoy(g, [x + 0.85, 3.16, z]);
}

function bench(g: Geometry, x: number, z: number) {
  const s = Math.sign(x);
  for (const a of [-1, 1]) {
    g.rod(
      [x - 0.22 * s, 2, z + a * 1.15],
      [x - 0.22 * s, 2.49, z + a * 1.15],
      0.04,
    );
    g.rod(
      [x + 0.22 * s, 2, z + a * 1.15],
      [x + 0.33 * s, 3.02, z + a * 1.15],
      0.042,
    );
    g.rod(
      [x - 0.28 * s, 2.46, z + a * 1.15],
      [x + 0.26 * s, 2.46, z + a * 1.15],
      0.04,
    );
  }
  for (let i = 0; i < 4; i++)
    g.box([x + s * (i - 1.5) * 0.14, 2.51, z], [0.129, 0.065, 2.9], timber, 5);
  for (let i = 0; i < 3; i++)
    g.box(
      [x + s * (0.21 + i * 0.02), 2.66 + i * 0.15, z],
      [0.068, 0.129, 2.9],
      timber,
      5,
    );
}

function ladder(g: Geometry, s: number, z: number) {
  for (const dz of [-0.39, 0.39]) {
    const side = z + dz;
    const path: Point[] = [
      [6.92, 0.21],
      [6.65, 0.23],
      [6.57, 0.41],
      [6.57, 2.48],
      [6.69, 2.77],
      [7.03, 2.88],
      [7.39, 2.76],
      [7.5, 2.51],
      [7.5, 2],
    ].map(([x, y]) => [s * x, y, side]);
    g.pipe(path, 0.043);
    g.rod([s * 7.5, 2, side], [s * 7.5, 2.07, side], 0.11);
    g.rod([s * 6.87, 0.21, side], [s * 6.96, 0.21, side], 0.087);
  }
  for (let i = 1; i < 6; i++) {
    g.box([s * 6.57, 0.14 + i * 0.335, z], [0.144, 0.053, 0.79], chrome, 4);
    for (const dx of [-0.038, 0, 0.038])
      g.box([s * 6.57 + dx, 0.169 + i * 0.335, z], [0.013, 0.008, 0.74], iron);
  }
}

function marker(g: Geometry, s: number, z: number) {
  // The local horizontal axis follows the viewer looking toward each wall.
  const at = (u: number, v: number, inset = 0.046): Point => [
    s * (6.95 - inset),
    1.48 + v,
    z + s * u,
  ];
  g.box(at(0, 0, 0.019), [0.046, 0.34, 0.89], ivory);
  const ink = 0x402e20;
  const line = (u: number, v: number, w: number, h: number) =>
    g.box(at(u, v), [0.012, h, w], ink);
  for (const d of [-1, 1]) {
    line(-0.275, d * 0.092, 0.117, 0.024);
    line(-0.275 + d * 0.048, d * 0.046, 0.024, 0.096);
    line(-0.095, d * 0.092, 0.118, 0.024);
    line(-0.095 + d * 0.047, 0, 0.024, 0.183);
    line(0.093, d * 0.092, 0.118, 0.024);
    line(0.093 + d * 0.047, 0, 0.024, 0.183);
  }
  line(-0.275, 0, 0.117, 0.023);
  line(-0.187, -0.092, 0.023, 0.024);
  for (const u of [0.213, 0.267, 0.321]) line(u, -0.042, 0.021, 0.124);
  line(0.267, 0.012, 0.123, 0.024);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      g.add(new T.SphereGeometry(0.014, 6, 4), at(0.4 * a, 0.13 * b), iron);
}

function endWall(g: Geometry) {
  const brass = 0xb6955c;
  // A mechanical pace clock and two ceramic wave friezes.
  g.rod([0, 8.87, -15.8], [0, 8.87, -15.52], 1.14, iron);
  g.add(new T.CircleGeometry(1.035, 52), [0, 8.87, -15.51], ivory);
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30;
    g.add(
      new T.BoxGeometry(
        i % 5 ? 0.023 : 0.071,
        i % 5 ? 0.08 : 0.175,
        0.025,
      ).rotateZ(-a),
      [Math.sin(a) * 0.9, 8.87 + Math.cos(a) * 0.9, -15.485],
      iron,
    );
  }
  g.rod([0, 8.87, -15.42], [0.55, 9.19, -15.42], 0.044, iron);
  g.rod([0, 8.87, -15.38], [-0.34, 9.61, -15.38], 0.033, red, 6);
  for (const s of [-1, 1]) {
    g.box([s * 5.5, 7.12, -15.71], [7.58, 3.26, 0.22], 0x254442, 1);
    for (const y of [5.52, 8.72])
      g.box([5.5 * s, y, -15.58], [7.6, 0.086, 0.085], brass, 4);
    for (const x of [1.74, 9.26])
      g.box([s * x, 7.12, -15.58], [0.085, 3.2, 0.085], brass, 4);
    for (let k = 0; k < 4; k++) {
      const wave: Point[] = [];
      for (let i = 0; i <= 44; i++) {
        const t = i / 44;
        wave.push([
          s * (1.96 + t * 7),
          6.23 + k * 0.37 + 0.32 * Math.sin(t * 13 + k * 0.45),
          -15.52,
        ]);
      }
      g.pipe(wave, 0.054, k === 3 ? brass : 0x70a197, 6);
    }
    for (const x of [3.5, 5.95]) {
      g.box([s * x, 2.27, -14.22], [0.6, 0.54, 0.64], 0xa99876, 1);
      g.box([s * x, 2.58, -14.12], [0.84, 0.12, 0.91], 0x437a81, 4);
      for (const side of [-1, 1])
        g.rod(
          [s * x + side * 0.25, 2.37, -13.89],
          [s * x + side * 0.25, 2.37, -13.65],
          0.024,
        );
      g.rod([s * x - 0.25, 2.37, -13.65], [s * x + 0.25, 2.37, -13.65], 0.024);
    }
    ivy(g, s * 4.84, 2.11, -13.91, 1.61);
  }
}

function tower(g: Geometry) {
  g.box([0, 4.35, -14.81], [1.02, 4.7, 1.05], 0xbdab88, 1);
  for (const y of [4.35, 6.7]) {
    g.box([0, y, -13.92], [2.41, 0.24, 3.4], 0x978666, 1);
    g.box([0, y + 0.17, -12.66], [0.78, 0.099, 3.4], 0x558480, 4);
    for (const s of [-1, 1]) {
      for (const z of [-15.3, -14, -12.44])
        g.rod([s * 1.1, y, z], [s * 1.1, y + 0.97, z], 0.036, chrome);
      for (const h of [0.58, 0.97])
        g.rod([s * 1.1, y + h, -15.3], [s * 1.1, y + h, -12.44], 0.031, chrome);
    }
  }
  for (const z of [-15.22, -14.58]) g.rod([1.28, 2, z], [1.28, 7.56, z], 0.042);
  for (let i = 0; i < 15; i++)
    g.rod(
      [1.28, 2.3 + i * 0.315, -15.22],
      [1.28, 2.3 + i * 0.315, -14.58],
      0.031,
    );
}

function debris(g: Geometry) {
  const rand = g.random;
  for (let i = 0; i < 920; i++) {
    const s = rand() > 0.5 ? 1 : -1;
    const deck = i % 4 === 0;
    const x = s * (deck ? 7.7 + rand() * 2.4 : 6.72 - rand() ** 3 * 6.6);
    const z = rand() * 24 - 13;
    const h = 0.007 + 0.1 * rand() ** 3;
    const piece = new T.DodecahedronGeometry(1)
      .scale(0.026 + h * 1.45, h, 0.03 + h * 0.8)
      .rotateY(rand() * 6);
    g.add(
      piece,
      [x, (deck ? 2 : 0) + h * 0.82, z],
      [0x613f32, 0x816d50, 0x3f3932, 0xb6afa1, 0x466861][i % 5],
    );
  }
  for (let i = 0; i < 47; i++) {
    const s = i % 2 ? 1 : -1,
      x = s * (4.6 + rand() * 1.7),
      z = rand() * 23 - 12;
    g.box(
      [x, 0.05, z],
      [0.17, 0.085, 0.49 + rand() * 0.92],
      i % 3 ? timber : iron,
      5,
      rand() * 5,
    );
  }
  for (const [x, y, z] of [
    [-5.8, 0, 4],
    [-8.46, 2, 9],
    [5.74, 0, -5],
    [8.8, 2, 5],
  ]) {
    for (let i = 0; i < 3; i++) {
      const h = 0.26 + rand() * 0.15,
        px = x + Math.sign(x) * rand() * 0.21,
        pz = z + i * 0.67;
      const bag = new T.SphereGeometry(1, 12, 9);
      const p = bag.getAttribute("position");
      for (let k = 0; k < p.count; k++) {
        const a = p.getX(k),
          b = p.getY(k),
          c = p.getZ(k);
        const fold =
          1 + 0.087 * Math.sin(Math.atan2(a, c) * 9 + 2 * b) - 0.31 * b;
        p.setXYZ(k, a * fold, Math.max(-0.82, b), c * fold);
      }
      bag.computeVertexNormals();
      g.add(bag.scale(h, h, h), [px, y + h * 0.82, pz], 0x42444b, 0, 0.27);
      g.add(
        new T.CylinderGeometry(0.085, 0.029, 0.12, 7),
        [px, y + h * 1.82, pz],
        0x42444b,
      );
    }
    const cx = x - Math.sign(x) * 0.84;
    for (const s of [-1, 1]) {
      g.box([cx + 0.31 * s, y + 0.185, z], [0.02, 0.37, 0.75], 0x956839);
      g.box([cx, y + 0.185, z + 0.365 * s], [0.62, 0.37, 0.02], 0xa77b50);
      g.box(
        [cx + 0.42 * s, y + 0.397, z],
        [0.24, 0.016, 0.74],
        0xc28e53,
        6,
        0,
        s * 0.31,
      );
    }
  }
}

export function poolProps() {
  const g = new Geometry();
  hall(g);
  endWall(g);
  tower(g);
  station(g, 5.35);
  for (const s of [-1, 1]) {
    for (const z of [-7, 2.4, 10]) ladder(g, s, z);
    for (const z of [-10, 1, 8]) marker(g, s, z);
    for (const z of [-10, -2, 8]) bench(g, 9.65 * s, z);
    for (const z of [-12, -4, 4, 11]) {
      g.rod([6.95 * s, 0.49, z], [6.89 * s, 0.49, z], 0.162, 0x262423, 6);
      g.add(
        new T.TorusGeometry(0.16, 0.02, 6, 22).rotateY(Math.PI / 2),
        [6.88 * s, 0.49, z],
        chrome,
        4,
      );
      for (let j = -2; j <= 2; j++)
        g.box([6.87 * s, 0.49 + j * 0.048, z], [0.026, 0.019, 0.29], iron, 4);
    }
    for (const z of [-9, -1.8, 6.85]) ivy(g, s * 6.86, 2.12, z, 1.53);
    const x = s * 4.85;
    g.pipe(
      [
        [x, 2, 14.25],
        [x, 2.82, 14.25],
        [x, 2.96, 14],
        [x, 1.21, 11.38],
        [x, 0.94, 11.15],
        [x, 0, 11.15],
      ],
      0.048,
    );
    g.rod([x, 0, 11.15], [x, 0.07, 11.15], 0.14);
  }
  buoy(g, [-1.77, 0.096, 3.12], true);
  buoy(g, [4.2, 0.096, -4.8], true);
  debris(g);
  return g.finish();
}
