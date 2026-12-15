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
      const tile = lane ? 0x224653 : rand() < 0.2 ? 0x889791 : 0xb4b1a2;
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
  for (let i = 0; i < 28; i++) {
    const x = i * 0.5 - 6.75;
    for (let j = 0; j < 8; j++)
      box(
        x,
        j * 0.25 + 0.125,
        -13.98,
        0.49,
        0.24,
        0.05,
        j === 6 || [4, 13, 22].includes(i)
          ? teal
          : rand() < 0.25
            ? 0x668c70
            : 0xb6bf94,
        0.37,
        3,
      );
    box(x, 2.03, -14.1, 0.487, 0.083, 0.34, stone);
  }
  for (const s of [-1, 1]) {
    box(s * 9, 1, 0, 4, 2, 32, stone);
    box(0, 1, s * 15, 14, 2, 2, stone);
    if (s === 1) box(0, 7, 16, 22, 10, 0.4, 0x796e5e);
    else {
      box(0, 8.3, -16, 22, 7.4, 0.4, 0x796e5e);
      box(0, 3.3, -16, 14.6, 2.6, 0.4, 0x796e5e);
      for (const x of [-10, 10]) box(x, 3.3, -16, 2, 2.6, 0.4, 0x796e5e);
    }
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
          j === 6 ? teal : rand() < 0.25 ? 0x668c70 : 0xb6bf94,
          0.37,
          3,
        );
    for (let z = -16; z <= 16; z += 4) {
      box(s * 10.6, 6.5, z, 0.8, 9, 0.65, stone);
      box(s * 10.6, 9.8, z, 1.1, 0.5, 1, 0x776f61);
    }
  }
  box(0, 11.2, 0, 23, 0.5, 33, 0x726958);
  for (let z = -16; z <= 16; z += 4) box(0, 10.55, z, 22, 0.8, 0.45, iron);
  for (let i = 0; i < 7; i++) {
    const h = (7 - i) * 0.25;
    box(0, h / 2, 13.775 - i * 0.45, 14, h, 0.45, stone);
    box(0, h + 0.003, 13.59 - i * 0.45, 14, 0.009, 0.075, teal);
  }
  return records;
}
