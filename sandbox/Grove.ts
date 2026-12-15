import * as T from "three";
import { Geometry, Point } from "./Geometry";
import { block } from "./Layout";

// Small branching sprays with translucent serrated edges, reused at different
// scales and orientations. The alpha silhouette also casts a cutout shadow.
export function leafMap() {
  const canvas = document.createElement("canvas");
  canvas.height = canvas.width = 512;
  const c = canvas.getContext("2d")!;
  let n = 785;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 52; i++) {
    const a = rnd() * 6.28,
      r = rnd() ** 0.62 * 194;
    const x = 256 + Math.cos(a) * r,
      y = 256 + Math.sin(a) * r;
    c.strokeStyle = "#513929";
    c.lineWidth = 1.29;
    c.beginPath();
    c.moveTo(255, 256);
    c.lineTo(x, y);
    c.stroke();
    for (let j = 0; j < 34; j++) {
      const angle = rnd() * 6.283,
        span = rnd() * 46;
      c.save();
      c.translate(x + span * Math.sin(angle), y + span * Math.cos(angle));
      c.rotate(-angle + rnd() * 0.96);
      const size = 0.45 + 0.5 * rnd();
      c.scale(size, size);
      const shade = Math.round(56 + 199 * rnd());
      c.fillStyle = "rgb(" + shade + "," + shade + "," + shade + ")";
      c.beginPath();
      c.moveTo(-12, 0);
      c.quadraticCurveTo(-4, 12, 17, 0);
      c.quadraticCurveTo(1, -10, -12, 0);
      c.fill();
      c.restore();
    }
  }
  const tex = new T.CanvasTexture(canvas);
  return tex;
}

export function grove() {
  const g = new Geometry(19382),
    rand = g.random;
  function tree(x: number, z: number, h: number, shade: number, far = false) {
    const dx = 0.071 * h * (rand() - 0.5);
    const wood = 0x534634;
    if (Math.abs(x) < 32 && z > -59 && z < 25)
      block(x, z, h * 0.058, h * 0.058);
    const trunk = new T.CylinderGeometry(
      h * 0.009,
      h * 0.031,
      h * 0.57,
      9,
    ).rotateZ(-dx / (h * 0.57));
    g.add(trunk, [x + dx * 0.5, 2 + h * 0.278, z], wood, 5);
    for (let k = 0; k < (far ? 6 : 12); k++) {
      const a = k * 2.4,
        side = h * (0.14 + 0.17 * rand()) * (1 - 0.058 * k);
      const tx = x + Math.cos(a) * side + dx,
        tz = z + Math.sin(a) * side,
        ty = 2 + h * (0.51 + 0.034 * k + rand() * 0.14);
      const mid: Point = [
        x + dx + (tx - x - dx) * 0.68,
        ty - h * 0.128,
        z + (tz - z) * 0.68,
      ];
      g.rod(
        [x + dx * 0.77, 2 + h * (0.29 + k * 0.022), z],
        mid,
        h * 0.012,
        wood,
        5,
      );
      g.rod(mid, [tx, ty, tz], h * 0.006, wood, 5);
      const size = h * (far ? 0.545 : 0.353);
      for (let j = 0; j < (far ? 4 : 7); j++) {
        // Cup each spray. Interpolated canopy curvature breaks up the straight
        // intersections and hard planar lighting of crossed leaves.
        const q = new T.PlaneGeometry(size, size * 0.88, 2, 2);
        const v = q.getAttribute("position");
        for (let i = 0; i < v.count; i++) {
          v.setZ(i, (-0.39 * (v.getX(i) ** 2 + v.getY(i) ** 2)) / size);
        }
        q.computeVertexNormals();
        q.rotateZ(rand() * 3)
          .rotateX(rand() * 2.56 - 1.28)
          .rotateY(j * 2.4 + rand());
        const color = new T.Color(shade).multiplyScalar(
          0.37 + rand() * 0.83 + k * 0.058,
        );
        g.add(
          q,
          [
            tx + (rand() - 0.5) * size * 0.52,
            ty + (rand() - 0.5) * size * 0.53,
            tz + (rand() - 0.5) * size * 0.52,
          ],
          color.getHex(),
          11,
        );
      }
    }
  }
  const colors = [0xb58a25, 0x637327, 0x475c22, 0x769437, 0x385329, 0xba5923];
  for (const [x, z, h] of [
    [-14, 9, 8.4],
    [-17, -2.8, 6.2],
    [-15, -13, 8.4],
    [14, 7, 9.2],
    [14, -9, 7.9],
    [14.53, -24.84, 8.2],
    [-9.87, -26, 6.74],
    [9.5, -48, 7.6],
    [-3.94, -49.6, 6.38],
    [-13.9, -48.92, 8.47],
    [23.82, -36.6, 7.6],
    [-24.34, -28.26, 8.83],
  ]) {
    tree(x, z, h, colors[Math.floor(rand() * colors.length)]);
  }
  for (let i = 0; i < 97; i++) {
    const angle = i * 2.399,
      dist = 39 + rand() * 18;
    tree(
      Math.cos(angle) * dist,
      Math.sin(angle) * dist - 17,
      4 + rand() * 9,
      colors[Math.floor(rand() * colors.length)],
      true,
    );
  }
  return g.finish();
}
