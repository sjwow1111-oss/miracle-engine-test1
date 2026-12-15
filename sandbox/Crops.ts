import * as T from "three";
import { fields } from "./Layout";
import { Point } from "./Geometry";

// One tuft in local metres. Each joint carries two vertices so blades can
// twist, the stem is capped by a drooping panicle and near grains have volume.
class Plant {
  positions: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  push(p: Point, rgb: number, gain: number) {
    const c = new T.Color(rgb);
    this.positions.push(...p);
    this.colors.push(c.r * gain, c.g * gain, c.b * gain);
    return this.positions.length / 3 - 1;
  }
  strip(
    steps: number,
    at: (t: number) => Point,
    width: (t: number) => number,
    angle: number,
    rgb: number,
    gain = 0.27,
  ) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        [x, y, z] = at(t),
        r = width(t),
        a = angle + t * 0.56;
      const l = gain + (1 - gain) * t;
      const k = this.push(
        [x - r * Math.sin(a), y, z + r * Math.cos(a)],
        rgb,
        l,
      );
      this.push([x + r * Math.sin(a), y, z - r * Math.cos(a)], rgb, l);
      if (i) this.indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  kernel([x, y, z]: Point, rgb: number) {
    const k = this.push([x, y + 0.014, z], rgb, 1.3);
    for (let i = 0; i < 4; i++)
      this.push(
        [x + Math.cos(i * 1.571) * 0.0058, y, z + Math.sin(i * 1.571) * 0.0058],
        rgb,
        i % 2 ? 0.89 : 1.24,
      );
    this.push([x, y - 0.014, z], rgb, 0.55);
    for (let i = 0; i < 4; i++)
      this.indices.push(
        k,
        k + 1 + i,
        k + 1 + ((i + 1) % 4),
        k + 5,
        k + 1 + ((i + 1) % 4),
        k + 1 + i,
      );
  }
  finish() {
    const g = new T.InstancedBufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("pigment", new T.Float32BufferAttribute(this.colors, 3));
    return g;
  }
}

function rice(lod: number) {
  const plant = new Plant();
  const coarse = lod === 2,
    near = lod === 0;
  for (let i = 0; i < (coarse ? 6 : near ? 16 : 11); i++) {
    const a = i * 2.399,
      c = Math.cos(a),
      s = Math.sin(a),
      span = 0.18 + 0.12 * Math.cos(a * 4);
    const h = 0.47 + 0.36 * (0.5 + 0.5 * Math.sin(8.23 * i));
    plant.strip(
      coarse ? 2 : near ? 6 : 3,
      (t) => [
        c * span * t ** 1.8,
        h * (1.58 * t - 0.58 * t ** 4),
        s * span * t ** 1.8,
      ],
      (t) => (coarse ? 0.069 : near ? 0.019 : 0.033) * (1 - t * t),
      a,
      [0x948f32, 0xa98336, 0x717c2b, 0x817b17, 0xc39945][i % 5],
      0.11,
    );
  }
  for (let i = 0; i < (coarse ? 2 : 3); i++) {
    const a = i * 2.21,
      c = Math.cos(a),
      s = Math.sin(a);
    const h = 1.045 - i * 0.061;
    const base = (t: number): Point => [c * t * 0.083, h * t, s * t * 0.083];
    const head = (t: number): Point => [
      c * (0.083 + 0.175 * t),
      h + 0.116 * t - 0.275 * t * t,
      s * (0.083 + 0.175 * t),
    ];
    plant.strip(1, base, () => (coarse ? 0.021 : 0.006), a, 0xdcaf38);
    if (near) plant.strip(1, base, () => 0.005, a + 1.571, 0xd5ab38);
    plant.strip(
      coarse ? 2 : 5,
      head,
      (t) => (near ? 0.0035 : coarse ? 0.041 : 0.019) * (1 - 0.59 * t),
      a,
      0xefbd41,
      0.99,
    );
    if (!near)
      plant.strip(
        2,
        head,
        (t) => (coarse ? 0.032 : 0.017) * (1 - 0.59 * t),
        a + 1.5,
        0xf5c94d,
        0.84,
      );
    if (near)
      for (let j = 0; j < 8; j++) {
        const [x, y, z] = head((j + 0.3) / 8);
        const sign = j % 2 ? -1 : 1;
        const side = (t: number): Point => [
          x + 0.017 * c * t + 0.027 * sign * s * t,
          y - 0.07 * t,
          z + 0.017 * s * t - 0.027 * sign * c * t,
        ];
        plant.strip(1, side, () => 0.0026, a + 0.7, 0xedbc49);
        for (let k = 1; k <= 3; k++)
          plant.kernel(side(k / 3), k === 3 ? 0xd39b28 : 0xf5c751);
      }
  }
  return plant.finish();
}

function grass() {
  const p = new Plant();
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    p.strip(
      2,
      (t) => [
        Math.cos(a) * (0.055 + t * t * 0.103),
        (0.18 + 0.112 * Math.cos(i * 6.8)) * t,
        Math.sin(a) * (0.055 + t * t * 0.103),
      ],
      (t) => 0.019 * (1 - t),
      a,
      [0x767d21, 0xaa9c39, 0x5d7422][i % 3],
      0.21,
    );
  }
  return p.finish();
}

const vertexShader = `
precision highp float;
in vec3 position,pigment;
in vec4 plant;
uniform mat4 projectionMatrix,viewMatrix,farVP;
uniform float time;
out vec3 tint;
out vec3 shadowUV;
out float distanceFromEye;
void main(){
  float c=cos(plant.z),s=sin(plant.z);
  vec2 root=plant.xy;
  float gust=sin(dot(root,vec2(.93,.46))-time*1.6)*.65+
    sin(dot(root,vec2(.23,1.71))-time*2.7+plant.w)*.35;
  vec3 p=vec3(root.x,1.982,root.y)+position*plant.w;
  p.xz=root+mat2(c,s,-s,c)*position.xz*plant.w;
  p.xz+=vec2(.086,.035)*position.y*position.y*(gust+.32);
  vec4 mv=viewMatrix*vec4(p,1.);
  distanceFromEye=-mv.z;
  shadowUV=(farVP*vec4(p,1.)).xyz*.5+.5;
  float patchiness=sin(.87*root.x+sin(.83*root.y))*cos(root.y*1.44+sin(root.x));
  tint=pigment*(.89+.17*sin(plant.z*6.)+.14*patchiness+.096*gust);
  tint.g*=.95+.16*cos(plant.z)+.06*patchiness;
  gl_Position=projectionMatrix*mv;
}`;
const fragmentShader = `
precision highp float;
in vec3 tint,shadowUV;
in float distanceFromEye;
uniform highp sampler2DShadow farMap;
out vec4 result;
void main(){
  float sunlight=texture(farMap,shadowUV-vec3(0.,0.,.00068));
  vec3 grain=tint*(vec3(.264,.293,.32)+vec3(.89,.75,.43)*sunlight);
  result=vec4(mix(grain,vec3(.8,.78,.62),1.-exp(-.000084*distanceFromEye*distanceFromEye)),0.);
}`;

export class Crops {
  readonly group = new T.Group();
  readonly count: number;
  private material: T.RawShaderMaterial;
  private meshes: T.Mesh<T.InstancedBufferGeometry, T.RawShaderMaterial>[] = [];
  private rows: Float32Array;
  private grassRoots: Float32Array;
  private prevOrientation = new T.Quaternion();
  private projection = new T.Matrix4();
  private frustum = new T.Frustum();
  private vp = new T.Matrix4();
  private prev = new T.Vector3(Infinity, 0, Infinity);
  private time = { value: 0 };

  constructor(farVP: T.Matrix4, farMap: T.Texture) {
    this.material = new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      side: T.DoubleSide,
      vertexShader,
      fragmentShader,
      uniforms: {
        time: this.time,
        farVP: { value: farVP },
        farMap: { value: farMap },
      },
    });
    let seed = 569;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const plants: number[] = [],
      verge: number[] = [];
    for (const { x, z, w, d } of fields) {
      for (let i = 0; i < 36; i++)
        for (let j = 0; j < 28; j++) {
          plants.push(
            x + ((i + 0.34 + 0.28 * rand()) * w) / 36,
            z + ((j + 0.32 + 0.36 * rand()) * d) / 28,
            rand() * 6.28,
            0.83 + rand() * 0.27,
          );
        }
      for (let i = 0; i < 320; i++) {
        const t = rand(),
          edge = rand() * 0.26;
        verge.push(
          ...(i % 2
            ? [x + t * w, z + (i % 4 === 1 ? -edge : d + edge)]
            : [x + (i % 4 === 2 ? -edge : w + edge), z + t * d]),
          rand() * 6.28,
          0.61 + rand(),
        );
      }
    }
    for (let i = 0; i < 3900; i++) {
      const x = rand() * 65 - 32,
        z = -58 + rand() * 81;
      if (
        (Math.abs(x) < 12 && z > -25 && z < 17) ||
        (Math.abs(x) < 24 && z < -25 && z > -46) ||
        (x > -3 && x < 14 && z < -46)
      )
        continue;
      verge.push(x, z, rand() * 6.28, 0.82 + rand() * 1.32);
    }
    // Stray tufts encroach on the lane in clusters between the wheel tracks.
    for (let i = 0; i < 1180; i++) {
      const z = -26 - rand() * 20;
      const s = rand() < 0.5 ? -1 : 1;
      const x =
        i % 7
          ? s *
            (1.47 -
              rand() * 0.34 +
              0.108 * Math.sin(z * 2.2) +
              0.094 * Math.sin(z * 0.8))
          : rand() * 0.36 - 0.18;
      verge.push(
        x,
        z,
        rand() * 6.28,
        i % 7 ? 0.37 + rand() * 0.53 : 0.11 + rand() * 0.26,
      );
    }
    this.grassRoots = new Float32Array(verge);
    this.rows = new Float32Array(plants);
    this.count = plants.length / 4;
    for (const geo of [rice(0), rice(1), rice(2), grass()]) {
      const isGrass = this.meshes.length === 3;
      const data = new T.InstancedBufferAttribute(
        new Float32Array(isGrass ? verge : plants),
        4,
      );
      geo.setAttribute("plant", data.setUsage(T.DynamicDrawUsage));
      geo.instanceCount = isGrass ? verge.length / 4 : 0;
      const mesh = new T.Mesh(geo, this.material);
      mesh.frustumCulled = false;
      this.meshes.push(mesh);
      this.group.add(mesh);
    }
  }
  update(camera: T.Camera, seconds: number) {
    this.time.value = seconds;
    const eye = camera.position;
    // Repack visible roots only after meaningful motion. Expand each plane
    // by plant size and the maximum translation/rotation between two updates.
    if (
      eye.distanceToSquared(this.prev) < 0.16 &&
      this.prevOrientation.angleTo(camera.quaternion) < 0.052 &&
      this.projection.equals(camera.projectionMatrix)
    )
      return;
    this.prev.copy(eye);
    this.prevOrientation.copy(camera.quaternion);
    this.projection.copy(camera.projectionMatrix);
    this.vp.multiplyMatrices(this.projection, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.vp);
    const attr = this.meshes.map(
      (m) => m.geometry.getAttribute("plant") as T.InstancedBufferAttribute,
    );
    const counts = [0, 0, 0, 0];
    const pos = new T.Vector3();
    for (const a of [this.rows, this.grassRoots]) {
      roots: for (let i = 0; i < a.length; i += 4) {
        pos.set(a[i], 2.49, a[i + 1]);
        const d = pos.distanceToSquared(eye);
        const margin = 1.42 + 0.055 * Math.sqrt(d);
        for (const plane of this.frustum.planes)
          if (plane.distanceToPoint(pos) < -margin) continue roots;
        const lod =
          a === this.grassRoots ? 3 : d < 4.6 ** 2 ? 0 : d < 11.5 ** 2 ? 1 : 2;
        const dest = attr[lod];
        dest.setXYZW(counts[lod]++, a[i], a[i + 1], a[i + 2], a[i + 3]);
      }
    }
    counts.forEach((n, i) => {
      this.meshes[i].geometry.instanceCount = n;
      attr[i].clearUpdateRanges();
      if (n) {
        attr[i].addUpdateRange(0, n * 4);
        attr[i].needsUpdate = true;
      }
    });
  }
  dispose() {
    for (const m of this.meshes) m.geometry.dispose();
    this.material.dispose();
  }
}
