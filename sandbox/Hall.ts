import * as T from "three";
import { Geometry, Point, iron, timber, ivory } from "./Geometry";

const pi = Math.PI;
export function ivy(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  length: number,
) {
  const rand = g.random;
  for (let j = -3; j <= 3; j++) {
    const span = length * (0.46 + rand() * 0.54);
    const stem: Point[] = [];
    for (let i = 0; i <= Math.ceil(span * 9); i++) {
      const t = i / Math.ceil(span * 9);
      const p: Point = [
        x + 0.075 * Math.sin(t * 6 + j),
        y - span * t,
        z + j * 0.115 + 0.075 * Math.sin(t * 8 + j),
      ];
      stem.push(p);
      const size = (0.08 + rand() * 0.074) * (1 - 0.47 * t);
      const leaf = new T.OctahedronGeometry(1)
        .scale(0.27 * size, 1.2 * size, size)
        .rotateX((i % 2 ? 1 : -1) * 0.85)
        .rotateZ(rand() - 0.5)
        .rotateY(rand() * 3);
      g.add(
        leaf,
        p,
        [0x48521f, 0x738135, 0x33421b, 0x8a852e][Math.floor(rand() * 4)],
      );
    }
    g.pipe(
      stem.filter((_, i) => i % 3 === 0),
      0.009,
      0x514321,
      6,
    );
  }
}

function windowBay(g: Geometry, side: number, z: number) {
  const x = 10.84 * side,
    r = 1.66,
    y = 7.32;
  const frame = 0x342e27;
  // Spandrels close the corners of the original rectangular opening.
  const shape = new T.Shape();
  shape.moveTo(-2, 0);
  shape.lineTo(-r, 0);
  shape.absarc(0, 0, r, pi, 0, true);
  shape.lineTo(2, 0);
  shape.lineTo(2, 1.68);
  shape.lineTo(-2, 1.68);
  shape.closePath();
  const fill = new T.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: false,
    curveSegments: 12,
  });
  g.add(fill.rotateY(-pi / 2), [11 * side + 0.17, y, z], 0x8c7e67, 1);
  const arc = (radius: number): Point[] =>
    Array.from({ length: 17 }, (_, i) => [
      x,
      y + Math.sin((i * pi) / 16) * radius,
      z + Math.cos((i * pi) / 16) * radius,
    ]);
  g.pipe(arc(r), 0.09, frame);
  g.pipe(arc(0.72), 0.029, frame);
  for (let i = 1; i < 8; i++)
    g.rod(
      [x, y, z],
      [x, y + r * Math.sin((i * pi) / 8), z + r * Math.cos((i * pi) / 8)],
      0.023,
      frame,
    );
  for (let i = -3; i <= 3; i++)
    g.box(
      [x, (y + 4) / 2, z + (i * r) / 3],
      [0.085, y - 4, i % 3 === 0 ? 0.09 : 0.038],
      frame,
      4,
    );
  for (let i = 1; i <= 6; i++)
    g.box(
      [x, 4 + ((y - 4) * i) / 6, z],
      [0.075, i === 6 ? 0.081 : 0.034, r * 2],
      frame,
      4,
    );
  g.box([side * 10.62, 4, z], [0.74, 0.17, 3.42], 0xc1ab83, 1);
  if (z === -10 || z === 6) {
    for (let i = 0; i < 3; i++)
      g.add(
        new T.BoxGeometry(0.065, 0.21, 2.25).rotateX((i - 1) * 0.13),
        [side * 10.7, 4.52 + i * 0.29, z + 0.55],
        timber,
        5,
      );
  }
}

function flags(g: Geometry, z: number, h: number) {
  const cord = (x: number): Point => [
    x,
    h + 0.011 * x * x,
    z + 0.12 * Math.sin(x),
  ];
  g.pipe(
    Array.from({ length: 23 }, (_, i) => cord(i - 11)),
    0.014,
    iron,
  );
  for (let i = 0; i < 25; i++) {
    if (i === 7 || i === 18) continue;
    const x = (i - 12) * 0.82;
    const [a, b, c] = cord(x);
    const flag = new T.ConeGeometry(0.3, 0.53 + g.random() * 0.15, 4)
      .scale(1, 1, 0.08)
      .rotateZ(pi + 0.023 * x)
      .rotateX(g.random() * 0.42 - 0.21);
    g.add(
      flag,
      [a, b - 0.295, c],
      [0xb6331d, 0xc3832a, 0x276b68, 0xd9ba83][i % 4],
    );
  }
}

export function hall(g: Geometry) {
  for (const s of [-1, 1]) {
    for (let z = -14; z < 16; z += 4) windowBay(g, s, z);
    for (let z = -16; z <= 16; z += 4) {
      for (const [y, w, h] of [
        [2.2, 1, 0.4],
        [3.99, 0.97, 0.23],
        [7.27, 1.03, 0.19],
        [9.52, 1.18, 0.23],
      ]) {
        g.box([s * 10.58, y, z], [w, h, w], 0xad9978, 1);
      }
      if (z % 8 === 0) ivy(g, s * 10.11, 7.38, z, 2.7);
    }
    for (let j = 0; j < 56; j++) {
      g.box(
        [7.13 * s, 2.02, j * 0.5 - 13.75],
        [0.47, 0.092, 0.489],
        j % 7 ? 0xe0d5af : 0xbca784,
        1,
      );
    }
    for (let j = 0; j < 6; j++) {
      const z = j * 5 - 12.5;
      g.box([s * 10.7, 2.89, z], [0.22, 1.72, 4.97], 0x48665b, 1);
      g.box([s * 10.55, 3.77, z], [0.19, 0.1, 4.96], 0x936339, 4);
    }
  }
  for (let z = -12; z <= 12; z += 4) {
    const bottom = (x: number): Point => [x, 9.13 - 0.017 * x * x, z];
    g.pipe(
      Array.from({ length: 21 }, (_, i) => bottom(i - 10)),
      0.105,
    );
    for (let i = -10; i < 10; i++) {
      const top: Point = [i + 0.5, 10.25, z];
      g.rod(bottom(i), top, 0.052);
      g.rod(bottom(i + 1), top, 0.052);
    }
    g.rod([0, 9.1, z], [0, 8.12, z], 0.022);
    g.add(new T.CylinderGeometry(0.09, 0.4, 0.27, 16), [0, 8, z], 0x314540, 4);
    g.add(new T.SphereGeometry(0.124, 10, 6), [0, 7.87, z], ivory);
  }
  flags(g, 4.6, 5.6);
  flags(g, -8, 4.9);
  for (const x of [-7.5, 7.5]) {
    g.box([x, 3.55, -15.76], [2.3, 3.1, 0.2], iron);
    for (const s of [-1, 1]) {
      g.box([x + s * 0.54, 3.52, -15.63], [1.02, 2.96, 0.15], 0x305755, 4);
      g.box([x + s * 0.54, 4.2, -15.53], [0.63, 0.76, 0.06], 0x172324);
      g.rod([x + s * 0.16, 3.1, -15.49], [x + s * 0.16, 3.49, -15.49], 0.032);
    }
  }
}
