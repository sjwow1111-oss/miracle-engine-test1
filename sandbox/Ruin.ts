import * as T from "three";
import { Geometry, Point, iron, timber, ivory } from "./Geometry";
import { block } from "./Layout";

// Fracture an anisotropic boulder with two independently tilted cut planes.
// Deformation depends only on position, keeping shared edges welded.
export function rubble(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const rnd = g.random;
  const mesh = new T.IcosahedronGeometry(1, r > 0.21 ? 2 : r > 0.067 ? 1 : 0);
  const v = mesh.getAttribute("position");
  const phase = rnd() * 60,
    width = 0.38 + rnd() * 0.58,
    height = 0.18 + rnd() * 0.62;
  const a = rnd() - 0.5,
    b = rnd() - 0.5,
    cut = 0.52 + rnd() * 0.36;
  let bottom = Infinity;
  for (let i = 0; i < v.count; i++) {
    const u = v.getX(i),
      w = v.getZ(i),
      h = v.getY(i);
    const grain =
      1 +
      0.14 * Math.sin(u * 5 + w * 6 + phase) * Math.sin(h * 7 - u * 4) +
      0.075 * Math.cos(13 * u - 6 * w + 3 * h + phase);
    const px = Math.min(u * grain, cut + h * a + w * 0.18);
    const py = Math.max(-0.61, Math.min(h * grain, 0.56 + px * b - w * 0.37));
    bottom = Math.min(bottom, py);
    v.setXYZ(i, px, py, w * grain + 0.27 * px + 0.13 * h);
  }
  mesh.computeVertexNormals();
  // Preserve broken faces but soften the unfractured portions.
  const n = mesh.getAttribute("normal");
  const d = new T.Vector3(),
    f = new T.Vector3();
  for (let i = 0; i < v.count; i++) {
    f.fromBufferAttribute(n, i);
    d.fromBufferAttribute(v, i).normalize();
    f.lerp(d, 0.42).normalize();
    n.setXYZ(i, f.x, f.y, f.z);
  }
  mesh.scale(r, height * r, width * r).rotateY(rnd() * 6.28);
  const colors = [
    0x918472, 0x736255, 0x464036, 0x918877, 0x806456, 0x4c4e45, 0x645e59,
    0xb7aa8f,
  ];
  g.add(
    mesh,
    [x, y - bottom * height * r * 0.92, z],
    colors[Math.floor(rnd() * colors.length)],
    7,
    0.91,
  );
}

export function brokenChair(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  yaw: number,
) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  // A chair on its side, with a sheared front leg and two loose back slats.
  const board = (
    u: number,
    v: number,
    w: number,
    a: number,
    b: number,
    d: number,
    angle = 0,
  ) =>
    g.box(
      [x + c * u + s * w, y + v, z - s * u + c * w],
      [a, b, d],
      timber,
      5,
      yaw,
      angle,
    );
  board(0, 0.27, 0, 0.064, 0.52, 0.54);
  for (const k of [0, 0.48]) {
    board(0.21, 0.033 + k, -0.24, 0.98, 0.06, 0.062, 0.03);
    board(-0.16, 0.033 + k, 0.24, k ? 0.24 : 0.44, 0.058, 0.058, k ? 0.19 : 0);
  }
  board(0.64, 0.262, -0.24, 0.135, 0.51, 0.041, -0.05);
  board(0.46, 0.217, -0.245, 0.101, 0.44, 0.04, 0.156);
  board(-0.31, 0.265, -0.24, 0.052, 0.46, 0.052);
  board(0.14, 0.045, 0.48, 0.623, 0.041, 0.08, 0.06);
  block(x + 0.12 * c, z - 0.12 * s, 1.04, 0.84);
}

function collapsedBench(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  yaw: number,
) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  for (let i = 0; i < 4; i++) {
    const w = (i - 1.5) * 0.154;
    g.box(
      [x + w * s, y + 0.254 + i * 0.009, z + w * c],
      [i === 1 ? 1.65 : 2.51, 0.072, 0.139],
      timber,
      5,
      yaw + i * 0.009,
      0.169,
    );
  }
  for (const u of [-1, 1]) {
    const h = u > 0 ? 0.448 : 0.105;
    for (const w of [-0.232, 0.232])
      g.rod(
        [x + u * c + w * s, y, z - u * s + w * c],
        [x + u * c + w * s, y + h, z - u * s + w * c],
        0.036,
      );
    g.rod(
      [x + u * c - 0.29 * s, y + h, z - u * s - 0.29 * c],
      [x + u * c + 0.29 * s, y + h, z - u * s + 0.29 * c],
      0.035,
    );
  }
  block(x, z, Math.abs(c) * 2 + 0.61, Math.abs(s) * 2 + 0.61);
}
export function wrecks(g: Geometry) {
  brokenChair(g, 4.3, 0, 7.04, -0.91);
  brokenChair(g, -3.5, 0, -5.03, 0.68);
  brokenChair(g, 9.56, 2, -5, 0.85);
  collapsedBench(g, -4.57, 0, 7.77, 0.32);
  collapsedBench(g, 3.89, 0, -9.7, -0.19);
  collapsedBench(g, -5.8, 0, -10, 1.46);
  // A fallen louvered locker with buckled doors.
  g.box([5.65, 0.266, -1.4], [0.73, 0.532, 1.98], 0x37645c, 4);
  block(5.65, -1.4, 0.8, 2.1);
  for (const s of [-1, 1]) {
    g.box(
      [5.65 + s * 0.18, 0.59, -1.4],
      [0.345, 0.044, 1.93],
      0x4d7b72,
      4,
      0,
      s * 0.236,
    );
    for (let j = 0; j < 7; j++)
      g.box(
        [5.65 + s * 0.18, 0.617, -2.14 + j * 0.05],
        [0.221, 0.018, 0.02],
        iron,
        4,
        0,
        s * 0.236,
      );
  }
  for (const [x, y, z] of [
    [5.9, 0, 8.82],
    [-5.95, 0, -0.87],
    [4.91, 0, -11.5],
    [-2.01, 0, -12.72],
    [5.97, 0, 3.73],
    [-9.7, 2, -6.7],
    [9.71, 2, 12.67],
  ]) {
    for (let i = 0; i < 68; i++) {
      const t = g.random() * 6.283,
        dist = g.random() ** 0.71;
      const r = (0.046 + g.random() ** 2 * 0.49) * (1.1 - dist);
      rubble(
        g,
        x + Math.sin(t) * dist * 0.92,
        y,
        z + Math.cos(t) * dist * 1.42,
        r,
      );
    }
    for (let i = 0; i < 14; i++) {
      const chip = new T.CylinderGeometry(
        0.09,
        0.088,
        0.019,
        3 + Math.floor(g.random() * 3),
      )
        .scale(0.48 + g.random(), 1, 1)
        .rotateY(g.random() * 6);
      g.add(
        chip,
        [x + g.random() * 1.4 - 0.7, y + 0.012, z + g.random() * 3 - 1.5],
        i % 3 ? ivory : 0x54826e,
      );
    }
    if (!y) block(x, z, 0.63, 0.76);
  }
}
