import * as T from "three";

export type Point = [number, number, number];
export const vec = (p: Point) => new T.Vector3(...p);
export const iron = 0x53483d,
  chrome = 0xd1c5a5,
  timber = 0xaa7041,
  red = 0xeb481c,
  ivory = 0xfbe2ac;

// Bake local transforms into one indexed draw for all static set dressing.
export class Geometry {
  private positions: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private kinds: number[] = [];
  private indices: number[] = [];
  private uvs: number[] = [];
  constructor(private seed = 8324) {}
  random = () => (this.seed = (this.seed * 16807) % 2147483647) / 2147483647;
  add(g: T.BufferGeometry, at: Point, hex: number, kind = 6, rough = 0.72) {
    const c = new T.Color(hex),
      pos = g.getAttribute("position"),
      n = g.getAttribute("normal");
    const uv = g.getAttribute("uv");
    const start = this.kinds.length;
    for (let i = 0; i < pos.count; i++) {
      this.positions.push(
        pos.getX(i) + at[0],
        pos.getY(i) + at[1],
        pos.getZ(i) + at[2],
      );
      this.normals.push(
        Math.round(n.getX(i) * 32767),
        Math.round(n.getY(i) * 32767),
        Math.round(n.getZ(i) * 32767),
      );
      this.colors.push(
        Math.round(c.r * 65535),
        Math.round(c.g * 65535),
        Math.round(c.b * 65535),
        Math.round(rough * 65535),
      );
      this.kinds.push(kind);
      this.uvs.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0);
    }
    for (let i = 0; i < (g.index?.count ?? pos.count); i++)
      this.indices.push(start + (g.index?.getX(i) ?? i));
    g.dispose();
  }
  box(at: Point, size: Point, hex: number, kind = 6, yaw = 0, tilt = 0) {
    this.add(
      new T.BoxGeometry(...size).rotateZ(tilt).rotateY(yaw),
      at,
      hex,
      kind,
    );
  }
  rod(a: Point, b: Point, r: number, hex = iron, kind = 4) {
    const d = vec(b).sub(vec(a));
    const g = new T.CylinderGeometry(r, r, d.length(), 8);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        d.normalize(),
      ),
    );
    this.add(g, vec(a).lerp(vec(b), 0.5).toArray(), hex, kind, 0.32);
  }
  pipe(points: Point[], r: number, hex = chrome, kind = 4) {
    const path = new T.CatmullRomCurve3(points.map(vec));
    this.add(
      new T.TubeGeometry(path, points.length * 4, r, 8, false),
      [0, 0, 0],
      hex,
      kind,
      0.32,
    );
  }
  finish() {
    const g = new T.BufferGeometry();
    // Keep world positions and arbitrary UVs at full precision. Normalized
    // fixed-point attributes preserve dark linear colors in half the bytes.
    g.setIndex(this.indices);
    g.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("normal", new T.Int16BufferAttribute(this.normals, 3, true));
    g.setAttribute(
      "surface",
      new T.Uint16BufferAttribute(this.colors, 4, true),
    );
    g.setAttribute("kind", new T.Uint8BufferAttribute(this.kinds, 1));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uvs, 2));
    g.computeBoundingSphere();
    return g;
  }
}
