import * as T from "three";
import { Geometry, Point, ivory, timber, iron } from "./Geometry";
import { block, fields } from "./Layout";
import { rubble } from "./Ruin";

function house(g: Geometry) {
  const x = 4.85,
    z = -52;
  const tile = 0xa73c24,
    dark = 0x533d2a,
    cream = 0xe1cf9f,
    paint = 0x356051;
  block(x, z, 8.4, 5.6);
  g.box([x, 2.22, z], [8.61, 0.46, 5.73], 0x868070, 1);
  g.box([x, 3.82, z], [8.28, 2.76, 5.45], cream);
  g.box([x, 2.28, z + 3.08], [8.72, 0.57, 1.21], 0x8e7653, 5);
  block(x, z + 3.08, 8.72, 1.21);
  block(x - 3.43, z + 4.19, 3.46, 0.52);
  block(x, z + 4.17, 2.27, 0.71);
  for (let i = 0; i < 3; i++)
    g.box(
      [x, 2.082 + i * 0.089, z + 4.34 - i * 0.32],
      [2.26, 0.16 + i * 0.18, 0.34],
      0x9a9881,
      1,
    );
  for (let i = -2; i <= 2; i++) {
    g.box([x + i * 2.04, 3.76, z + 3.23], [0.172, 2.92, 0.17], dark, 5);
    g.box([x + i * 2.04, 5.03, z + 3.23], [0.34, 0.26, 0.33], paint, 5);
  }
  for (const s of [-1, 1]) {
    const front = z + s * 2.747;
    g.box([x, 4.9, front], [8.45, 0.16, 0.17], dark, 5);
    for (let j = 0; j < 4; j++) {
      const px = x + (j - 1.5) * 2.01;
      if (s === 1 && j === 2) continue;
      g.box([px, 3.93, front], [1.39, 1.31, 0.095], paint, 5);
      g.box([px, 3.94, front + s * 0.061], [1.25, 1.14, 0.035], 0x2d4139, 13);
      for (let k = -2; k < 3; k++)
        g.box(
          [px + k * 0.232, 3.94, front + s * 0.092],
          [0.025, 1.18, 0.03],
          0xbb905e,
          5,
        );
      for (let k = -1; k <= 1; k++)
        g.box(
          [px, 3.94 + k * 0.32, front + s * 0.093],
          [1.27, 0.028, 0.031],
          0xbb905e,
          5,
        );
    }
    g.box(
      [x + 1.02 + 0.369 * s, 3.63, z + 2.815],
      [0.73, 2.13, 0.125],
      paint,
      5,
    );
    for (let j = 0; j < 3; j++)
      g.box(
        [x + 1.02 + 0.369 * s, 3.01 + j * 0.59, z + 2.895],
        [0.56, 0.48, 0.048],
        0x243d36,
        5,
      );
    g.rod(
      [x + 1.02 + s * 0.092, 3.44, z + 2.9],
      [x + 1.02 + s * 0.092, 3.65, z + 2.9],
      0.031,
      0xc2a15d,
    );
    // Gable infill, two rafter courses and individual curved terracotta runs.
    const tri = new T.Shape();
    tri.moveTo(-2.94, 0);
    tri.lineTo(2.94, 0);
    tri.lineTo(0, 1.61);
    tri.closePath();
    g.add(
      new T.ExtrudeGeometry(tri, { depth: 0.14, bevelEnabled: false }).rotateY(
        -Math.PI / 2,
      ),
      [x + s * 4.13, 5.04, z],
      cream,
    );
    const pitch = 0.435 * s;
    g.add(
      new T.BoxGeometry(9.84, 0.2, 4.32).rotateX(pitch),
      [x, 5.75, z + 1.91 * s],
      tile,
    );
    for (let i = 0; i < 50; i++) {
      const px = x - 4.82 + i * 0.197;
      const color = [0xb83720, 0xc14c28, 0x94351e, 0xb84020][
        Math.floor(g.random() * 4)
      ];
      g.rod([px, 6.78, z], [px, 4.98, z + 3.9 * s], 0.111, color, 6);
      if (i % 3 === 0)
        g.rod([px, 6.47, z], [px, 4.68, z + 3.88 * s], 0.073, dark, 5);
    }
    for (let j = 0; j < 10; j++)
      g.rod(
        [x - 4.92, 6.81 - j * 0.183, z + s * j * 0.396],
        [x + 4.92, 6.81 - j * 0.183, z + s * j * 0.396],
        0.048,
        0xa53a25,
        6,
      );
    g.box([x, 4.76, z + 3.86 * s], [9.87, 0.18, 0.143], dark, 5);
    g.box([x + s * 4.155, 3.89, z], [0.13, 1.35, 2.19], paint, 5);
    g.box([x + s * 4.23, 3.89, z], [0.055, 1.19, 2.01], 0x263c38, 13);
    for (let k = -3; k <= 3; k++)
      g.box(
        [x + s * 4.28, 3.89, z + k * 0.277],
        [0.055, 1.2, 0.032],
        0xb39a68,
        5,
      );
  }
  g.rod([x - 5.02, 6.88, z], [x + 5.02, 6.88, z], 0.177, 0x942f1c, 6);
  g.box([x + 2.84, 6.36, z - 0.97], [0.65, 2.19, 0.71], 0x904932, 1);
  g.box([x + 2.84, 7.42, z - 0.97], [0.81, 0.2, 0.86], 0x6f4734);
  // Onggi jars on stones by the porch.
  for (let i = 0; i < 5; i++) {
    const size = 0.68 + g.random() * 0.44;
    const points = [
      [0.04, 0],
      [0.22, 0.01],
      [0.31, 0.19],
      [0.33, 0.39],
      [0.27, 0.55],
      [0.21, 0.62],
      [0.243, 0.66],
      [0.248, 0.69],
      [0.01, 0.71],
    ];
    g.add(
      new T.LatheGeometry(
        points.map(([w, h]) => new T.Vector2(w * size, h * size)),
        18,
      ),
      [x - 4.86 + i * 0.73, 2, z + 4.19],
      0x5c3621,
      0,
      0.23,
    );
  }
  // Washing line and pieces of fabric with uneven folds.
  for (const a of [-1, 1])
    g.rod(
      [-5.4 + a * 2.73, 2, -51],
      [-5.4 + a * 2.73, 4.43, -51],
      0.057,
      timber,
      5,
    );
  g.pipe(
    [
      [-8.13, 4.28, -51],
      [-5.4, 4.07, -51],
      [-2.67, 4.28, -51],
    ],
    0.014,
    iron,
  );
  for (let i = 0; i < 5; i++) {
    const px = -7.42 + i * 0.99,
      h = 0.66 + g.random() * 0.67;
    const cloth = new T.PlaneGeometry(0.84, h, 16, 6);
    const a = cloth.getAttribute("position");
    for (let j = 0; j < a.count; j++) {
      const xx = a.getX(j),
        yy = a.getY(j);
      a.setXYZ(
        j,
        xx,
        yy + 0.025 * (px + xx + 5.4) ** 2,
        0.063 * Math.sin(xx * 24) + 0.18 * (h * 0.5 - yy),
      );
    }
    cloth.computeVertexNormals();
    g.add(
      cloth,
      [px, 4.07 - h * 0.5, -51],
      [ivory, 0x64898b, 0xe6b765, 0x775647, ivory][i],
    );
  }
}

function scarecrow(g: Geometry) {
  const x = -3.2,
    z = -34.2;
  block(x, z, 0.41, 0.42);
  const straw = 0xe5b357;
  g.rod([x, 1.97, z], [x, 4.21, z], 0.069, timber, 5);
  g.rod([x - 1.04, 3.74, z], [x + 1.04, 3.67, z], 0.046, timber, 5);
  const coat = new T.CylinderGeometry(0.238, 0.366, 0.91, 24, 7);
  const p = coat.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i),
      a = p.getX(i);
    p.setXYZ(
      i,
      a + 0.026 * Math.sin(29 * a + 3 * h),
      h + Math.sin(a * 42) * 0.044,
      p.getZ(i) * 0.69 + 0.037 * Math.cos(a * 33 + h),
    );
  }
  coat.computeVertexNormals();
  g.add(coat, [x, 3.345, z], 0xb53d23, 12);
  for (const s of [-1, 1]) {
    g.add(
      new T.CylinderGeometry(0.156, 0.105, 0.887, 14).rotateZ(s * 1.333),
      [x + s * 0.553, 3.634, z],
      0xb33d23,
      12,
    );
    for (let j = 0; j < 22; j++) {
      const at: Point = [
        x + 0.89 * s,
        3.58 + g.random() * 0.106,
        z - 0.065 + g.random() * 0.13,
      ];
      g.rod(
        at,
        [
          x + (1.02 + g.random() * 0.221) * s,
          3.465 + g.random() * 0.232,
          z + g.random() * 0.21 - 0.104,
        ],
        0.009,
        straw,
        6,
      );
      const px = x + g.random() * 0.516 - 0.258;
      g.rod(
        [px, 2.986, z],
        [px + 0.137 * s, 2.8 - g.random() * 0.18, z + 0.24 * g.random()],
        0.011,
        straw,
        6,
      );
    }
    g.add(
      new T.SphereGeometry(0.029, 8, 6),
      [x + s * 0.088, 4.053, z + 0.21],
      0x30261b,
    );
  }
  g.add(
    new T.SphereGeometry(0.24, 18, 12).scale(1, 1.19, 0.89),
    [x, 4.04, z],
    0xe3b972,
    6,
  );
  for (let j = -3; j <= 3; j++)
    g.box(
      [x + 0.026 * j, 3.957 + j * j * 0.003, z + 0.197],
      [0.016, 0.029, 0.011],
      0x452c19,
    );
  g.add(
    new T.CylinderGeometry(0.13, 0.48, 0.23, 32).rotateZ(0.093),
    [x, 4.324, z],
    straw,
  );
  g.add(
    new T.TorusGeometry(0.464, 0.021, 6, 32)
      .rotateX(Math.PI / 2)
      .rotateZ(0.093),
    [x, 4.212, z],
    0xa4662b,
  );
  g.add(
    new T.TorusGeometry(0.204, 0.068, 8, 20).rotateX(Math.PI / 2),
    [x, 3.835, z],
    0x304955,
  );
  for (let j = 0; j < 4; j++)
    g.add(
      new T.SphereGeometry(0.023, 6, 4),
      [x, 3.656 - j * 0.182, z + 0.209],
      ivory,
    );
}

function utilities(g: Geometry) {
  for (let i = 0; i < 5; i++) {
    const z = -21 - i * 10.2,
      x = -12.29;
    block(x, z, 0.27, 0.27);
    g.rod([x, 1.94, z], [x, 9.25, z], 0.127, 0x766a52, 5);
    g.box([x, 8.42, z], [2.19, 0.11, 0.136], iron);
    for (const j of [-1, 0, 1]) {
      const px = x + j * 0.88;
      g.rod([px, 8.42, z], [px, 8.71, z], 0.066, ivory, 6);
      if (i !== 4)
        g.pipe(
          [
            [px, 8.71, z],
            [px, 8.12 + j * 0.103, z - 5.1],
            [px, 8.71, z - 10.2],
          ],
          0.014,
          0x211e19,
          6,
        );
    }
    if (i % 2 === 1)
      g.rod([x + 0.32, 7.05, z], [x + 0.32, 7.89, z], 0.218, 0x526562, 4);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = s * (1.68 + i * 0.16),
        z = -27.05;
      g.rod([x, 2, z], [x, 2.7 + g.random() * 0.17, z], 0.058, 0x845835, 5);
    }
    g.box([s * 2.55, 2.61, -27], [2, 0.073, 0.11], timber, 5);
    block(s * 2.55, -27, 2, 0.18);
    for (let j = 0; j < 2; j++) {
      const x = s * 28.9;
      g.rod(
        [x, 2.37 + j * 0.44, -57],
        [x, 2.37 + j * 0.44, 21],
        0.062,
        timber,
        5,
      );
    }
    for (let z = -57; z < 22; z += 2)
      g.rod([s * 28.9, 1.98, z], [s * 28.9, 3, z], 0.08, timber, 5);
    block(s * 28.9, -18, 0.2, 78);
    for (let i = 0; i < 46; i++) {
      const x = s * (1.72 + i * 0.53);
      const size = 0.328 + g.random() * 0.128;
      if (x < 3.42 || x > 6.3) rubble(g, x, 2, -46.96, size);
    }
    if (s < 0) block(-13.6, -46.96, 24, 0.57);
    else {
      block(2.42, -46.96, 1.93, 0.66);
      block(16.17, -46.96, 19.65, 0.71);
    }
  }
}

function meadow(g: Geometry) {
  const rand = g.random;
  // Cosmos and seed heads along the raised paddy edges.
  // Pebbles and little stones at the edge of the dirt track.
  for (let i = 0; i < 305; i++) {
    const x = (i % 2 ? 1 : -1) * (0.15 + rand() ** 0.62 * 1.29);
    const z = -25.38 - rand() * 20.72;
    rubble(g, x, 1.991, z, 0.012 + rand() ** 3 * 0.052);
  }
  for (let i = 0; i < 324; i++) {
    const s = i % 2 ? 1 : -1;
    const x = s * (i % 5 === 0 ? 1.24 + rand() * 0.3 : 2 + rand() * 21);
    const z = i % 5 === 0 ? -28 - rand() * 16 : -27.42 + rand() * 0.57;
    const h = 0.15 + rand() * 0.34;
    g.rod([x, 1.98, z], [x + 0.07, 2 + h, z], 0.006, 0x586227, 6);
    const color = [0xe99fa1, ivory, 0xecba31, 0xc65756][i % 4];
    for (let j = 0; j < 6; j++) {
      const a = j * 1.047;
      const petal = new T.OctahedronGeometry(0.029)
        .scale(0.43, 0.18, 1)
        .rotateX(0.4)
        .rotateY(a);
      g.add(
        petal,
        [x + 0.07 + 0.027 * Math.sin(a), 2 + h, z + 0.027 * Math.cos(a)],
        color,
      );
    }
    g.add(
      new T.IcosahedronGeometry(0.015),
      [x + 0.07, 2 + h + 0.006, z],
      0xfdae1a,
    );
  }
}

export function farm() {
  const g = new Geometry(9943);
  // Leave the basin open. The soil meets the deck at y=2.
  g.box([0, 1.73, -65], [174, 0.52, 82], 0x988459, 10);
  g.box([0, 1.73, 51], [174, 0.52, 70], 0x988459, 10);
  for (const s of [-1, 1])
    g.box([s * 49, 1.73, -4], [76, 0.52, 40], 0x988459, 10);
  for (const { x, z, w, d } of fields) {
    g.box([x + w / 2, 1.981, z + d / 2], [w, 0.05, d], 0x634629, 14);
    for (const s of [-1, 1]) {
      g.box(
        [x + ((s + 1) * w) / 2, 2, z + d / 2],
        [0.14, 0.11, d],
        0x7c7034,
        1,
      );
      g.box(
        [x + w / 2, 2, z + ((s + 1) * d) / 2],
        [w, 0.12, 0.14],
        0x7c7034,
        1,
      );
    }
  }
  house(g);
  scarecrow(g);
  utilities(g);
  meadow(g);
  return g.finish();
}
