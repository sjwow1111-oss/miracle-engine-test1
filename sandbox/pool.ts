import { Color } from "three";

export function pool() {
  const records: number[] = [];
  const color = new Color();
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    hex: number,
    r = 0.75,
    kind = hex === iron ? 0 : 1,
  ) {
    color.setHex(hex);
    records.push(x, y, z, w, h, d, color.r, color.g, color.b, r, kind);
  }
  const stone = 0xb5ac94,
    iron = 0x384448,
    teal = 0x277c79;
  box(0, -0.2, 0, 15, 0.32, 30, 0x586568);
  let seed = 47;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 28; i++)
    for (let j = 0; j < 56; j++) {
      const lane =
        [4, 13, 22].includes(i) ||
        ((j === 3 || j === 52) && [3, 5, 12, 14, 21, 23].includes(i));
      const tile = lane ? 0x224653 : rand() < 0.2 ? 0x91aca4 : 0xb2c8bb;
      box(
        i * 0.5 - 6.75,
        -0.025,
        j * 0.5 - 13.75,
        0.49,
        0.05,
        0.49,
        tile,
        0.23 + rand() * 0.22,
        2,
      );
    }
  for (const s of [-1, 1]) {
    box(s * 9, 1, 0, 4, 2, 32, stone);
    box(0, 1, s * 15, 14, 2, 2, stone);
    box(0, 7, s * 16, 22, 10, 0.4, 0x796e5e);
    box(s * 11, 3, 0, 0.4, 2, 32, stone);
    box(s * 11, 10, 0, 0.4, 2, 32, stone);
    for (let i = 0; i < 56; i++)
      for (let j = 0; j < 8; j++)
        box(
          s * 6.98,
          j * 0.25 + 0.125,
          i * 0.5 - 13.75,
          0.05,
          0.24,
          0.49,
          j === 6 ? teal : rand() < 0.25 ? 0x90bcb1 : 0xbacdc0,
          0.37,
          3,
        );
    for (let z = -16; z <= 16; z += 4) {
      box(s * 10.6, 6.5, z, 0.8, 9, 0.65, stone);
      box(s * 10.6, 9.8, z, 1.1, 0.5, 1, 0x776f61);
      if (z < 16) {
        for (let k = 1; k < 4; k++)
          box(s * 11, 6.5, z + k, 0.13, 5, 0.07, iron);
        for (const y of [5.5, 7.8]) box(s * 11, y, z + 2, 0.12, 0.09, 4, iron);
      }
    }
  }
  box(0, 11.2, 0, 23, 0.5, 33, 0x726958);
  for (let z = -16; z <= 16; z += 4) box(0, 10.55, z, 22, 0.8, 0.45, iron);
  for (let i = 0; i < 5; i++)
    box(0, 1.35 - i * 0.3, 13.6 - i * 0.55, 14, 0.3, 0.55, stone);
  for (const z of [-8, 6]) {
    for (const offset of [-0.45, 0.45]) {
      box(6.6, 1.45, z + offset, 0.08, 2.8, 0.08, iron);
      box(7, 2.85, z + offset, 0.88, 0.08, 0.08, iron);
      box(7.4, 2.42, z + offset, 0.08, 0.86, 0.08, iron);
    }
    for (let i = 1; i < 6; i++) box(6.6, i * 0.36, z, 0.08, 0.07, 0.9, iron);
  }
  for (let i = 0; i < 350; i++) {
    const h = 0.025 + rand() * 0.12;
    box(
      (rand() > 0.5 ? 1 : -1) * (6 - rand() ** 3 * 5),
      h / 2,
      rand() * 24 - 13,
      0.06 + rand() * 0.26,
      h,
      0.08 + rand() * 0.18,
      rand() < 0.5 ? 0x766450 : stone,
    );
  }
  return records;
}
