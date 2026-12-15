// Metres. +Y is up, the countryside is north (-Z).
export type Rect = [number, number, number, number];
export const fields = [-1, 1].flatMap((s) =>
  [1.55, 12.9].flatMap((u) =>
    [-45, -35.65].map((v) => ({
      x: s > 0 ? u : -u - 10.25,
      z: v,
      w: 10.25,
      d: 8.1,
    })),
  ),
);
export const obstacles: Rect[] = [];
export function block(x: number, z: number, w: number, d: number) {
  obstacles.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
}
// Footprint of the pool, stair rails and structural columns.
for (const s of [-1, 1]) {
  block(11 * s, -4, 0.42, 40);
  block(10.72 * s, 0, 0.32, 30);
  block(10 * s, -16, 2, 0.4);
  block(4 * s, -17.42, 0.2, 2.84);
  block(4 * s, -22.58, 0.2, 2.84);
  block(6.25 * s, -24, 9.5, 0.3);
  block(7 * s, 0, 0.16, 28);
  block(4.85 * s, 12.69, 0.12, 3.2);
  for (let z = -16; z <= 16; z += 4) block(s * 10.58, z, 1, 1);
  for (const z of [-7, 2.4, 10]) block(s * 7.04, z, 1.03, 0.89);
  for (const z of [-10, -2, s < 0 ? 8.97 : 8]) block(s * 9.65, z, 0.62, 2.9);
  for (const x of [3.5, 5.95]) block(s * x, -14.2, 0.84, 0.91);
}
block(0, 16, 22, 0.4);
block(0, -16, 14.6, 0.4);
block(0, -14, 14, 0.14);
block(0, -14.85, 2.69, 1.21);
block(-8.31, 5.35, 1.61, 1.24);
block(-5.69, 4.57, 1.23, 1.82);
block(5.52, -4.41, 1.53, 1.82);
block(9.06, 5.16, 1.99, 2.13);
block(-9.46, 11.7, 2, 2.13);

export function floor(x: number, z: number) {
  if (Math.abs(x) > 7 || z < -14 || z >= 14) return 2;
  return Math.max(0, Math.min(2, ((z - 10.85) * 2) / 3.15));
}
export function walkable(x: number, z: number) {
  if (x < -31 || x > 31 || z < -58 || z > 24) return false;
  const r = 0.235;
  for (const [l, n, e, s] of obstacles) {
    const dx = Math.max(0, l - x, x - e),
      dz = Math.max(0, n - z, z - s);
    if (dx * dx + dz * dz < r * r) return false;
  }
  return true;
}

export const places = [
  { name: "수영장", x: 3.54, z: 14.97, yaw: 0.32, pitch: -0.079 },
  { name: "풀 안쪽", x: -1.67, z: 5.47, yaw: 1.18, pitch: -0.035 },
  { name: "안전요원석", x: -7.94, z: 7.9, yaw: 0.31, pitch: -0.065 },
  { name: "다이빙대", x: 2.16, z: -5.1, yaw: 0.23, pitch: 0.28 },
  { name: "관리실", x: -8.33, z: -17.32, yaw: -0.46, pitch: -0.115 },
  { name: "방송실", x: 8.31, z: -17.29, yaw: 0.39, pitch: -0.115 },
  { name: "로비", x: 0, z: -17.49, yaw: 0, pitch: -0.065 },
  { name: "가을 들판", x: 0.27, z: -26.7, yaw: 0.016, pitch: -0.04 },
  { name: "허수아비", x: -0.76, z: -31.21, yaw: 0.58, pitch: -0.053 },
  { name: "빨간 지붕 집", x: -0.16, z: -44.97, yaw: -0.56, pitch: 0.052 },
];
