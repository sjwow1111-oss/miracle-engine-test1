import * as T from "three";
import { Geometry, Point, iron, chrome, ivory } from "./Geometry";
import { block } from "./Layout";

// North face of the annex. The canopy leaves the exit sign visible from the path.
export function entrance(g: Geometry) {
  const green = 0x486559;
  for (const s of [-1, 1]) {
    const x = s * 10.69;
    g.pipe(
      [
        [x, 6.01, -24.32],
        [x, 5.65, -24.37],
        [x, 2.29, -24.38],
        [x, 2.15, -24.65],
      ],
      0.068,
      iron,
    );
    for (const y of [2.47, 4.23, 5.46])
      g.box([x, y, -24.31], [0.071, 0.085, 0.32], green, 4);
    g.rod([s * 1.76, 4.45, -24.21], [s * 1.76, 5.55, -25.56], 0.034, iron);
    g.rod([s * 1.76, 5.52, -24.21], [s * 1.76, 5.52, -25.56], 0.043, iron);
    g.box([s * 1.76, 4.97, -24.218], [0.144, 1.21, 0.072], iron, 4);
    const xwall = s * 3.9;
    for (let k = 0; k < 3; k++) {
      // Strands of dead creeper and the new growth behind them.
      const vine: Point[] = [];
      for (let i = 0; i <= 24; i++) {
        const tx = xwall + 0.26 * k + 0.115 * Math.sin(i * 0.81 + k),
          y = 5.84 - i * (0.142 - k * 0.032);
        const tz = -24.321 - 0.055 * Math.sin(i);
        vine.push([tx, y, tz]);
        for (const side of [-1, 1]) {
          const leaf = new T.OctahedronGeometry(0.103)
            .scale(0.72, 1.49, 0.34)
            .rotateZ(side * 0.74)
            .rotateY(k * 0.59);
          g.add(
            leaf,
            [tx + 0.077 * side, y - 0.049, tz - 0.065],
            (i + k) % 2 ? 0x687029 : 0x414f21,
          );
        }
      }
      g.pipe(vine, 0.012, 0x524126, 5);
    }
  }
  g.box([0, 5.95, -24.31], [22.76, 0.155, 0.147], green, 4);
  for (let i = 0; i < 19; i++) {
    if (i === 3) continue;
    const sheet = new T.BoxGeometry(0.23, 0.052, 1.63).rotateX(-0.085);
    g.add(
      sheet,
      [(i - 9) * 0.219, 5.644, -24.91],
      i % 2 ? 0x376052 : 0x6e8575,
      4,
    );
  }
  g.rod([-2.11, 5.58, -25.704], [2.11, 5.58, -25.704], 0.044, iron);
  // A rusting road bike with spokes, hubs, a rear rack and a tilted stand.
  const x = -3.085,
    z = -24.78;
  const p = (u: number, v: number, w = 0): Point => [
    x + u,
    2 + v,
    z + 0.112 * v + w,
  ];
  const tire = 0x221f1c,
    frame = 0x438185;
  block(x, z, 1.86, 0.55);
  for (const side of [-1, 1]) {
    const u = side * 0.548;
    for (const [r, w, color] of [
      [0.324, 0.027, tire],
      [0.289, 0.013, chrome],
    ]) {
      g.add(
        new T.TorusGeometry(r, w, 6, 36).rotateX(0.111),
        p(u, 0.346),
        color,
        color === tire ? 6 : 4,
      );
    }
    for (let i = 0; i < 22; i++) {
      const a = (i * Math.PI) / 11;
      g.rod(
        p(u, 0.346, i % 2 ? 0.017 : -0.017),
        p(u + 0.29 * Math.sin(a), 0.346 + 0.288 * Math.cos(a)),
        0.0025,
        chrome,
      );
    }
    g.rod(p(u, 0.346, -0.073), p(u, 0.346, 0.073), 0.019, iron);
    g.rod(p(-0.548, 0.346, side * 0.052), p(-0.158, 0.771), 0.015, frame);
    g.rod(p(-0.548, 0.346, side * 0.052), p(-0.055, 0.326), 0.014, frame);
    g.rod(p(0.548, 0.346, side * 0.052), p(0.35, 0.902), 0.018, frame);
  }
  g.rod(p(-0.055, 0.326), p(-0.177, 0.89), 0.022, frame);
  g.rod(p(-0.055, 0.326), p(0.412, 0.723), 0.02, frame);
  g.rod(p(-0.164, 0.771), p(0.366, 0.846), 0.018, frame);
  g.rod(p(0.35, 0.87), p(0.31, 1.039), 0.015, chrome);
  g.pipe(
    [
      p(0.167, 1.013, -0.25),
      p(0.31, 1.039, -0.17),
      p(0.31, 1.039, 0.17),
      p(0.167, 1.013, 0.25),
    ],
    0.017,
    chrome,
  );
  g.add(
    new T.SphereGeometry(1, 12, 8).scale(0.127, 0.044, 0.081),
    p(-0.179, 0.897),
    tire,
  );
  g.add(
    new T.TorusGeometry(0.095, 0.011, 6, 20),
    p(-0.055, 0.326, -0.078),
    iron,
    4,
  );
  for (const y of [0.23, 0.41])
    g.rod(p(-0.055, y, -0.078), p(-0.548, 0.346, -0.078), 0.006, iron);
  g.rod(p(-0.122, 0.338), p(-0.229, 0, -0.14), 0.012, iron);
  g.rod(p(-0.554, 0.33, -0.055), p(-0.656, 0.743, -0.055), 0.009, iron);
  g.box(p(-0.541, 0.75), [0.377, 0.021, 0.166], iron, 4);
  g.box(p(-0.724, 0.714), [0.042, 0.065, 0.089], 0xbe3a29);
  g.add(new T.SphereGeometry(0.042, 9, 7), p(0.442, 0.943), ivory);
}
