import * as T from "three";
import wasmURL from "./native/visibility.wasm?url";

interface Visibility extends WebAssembly.Exports {
  memory: WebAssembly.Memory;
  capacity(): number;
  input(): number;
  output(): number;
  frustum(): number;
  cull(count: number): number;
}

const stride = 11;

export class Batch {
  static async create(records: number[]) {
    const response = await fetch(wasmURL);
    if (!response.ok) throw Error("WASM load failed");
    const { instance } = await WebAssembly.instantiate(
      await response.arrayBuffer(),
    );
    return new Batch(instance.exports as Visibility, records);
  }

  readonly geometry = new T.InstancedBufferGeometry();
  readonly count: number;
  private readonly planes: Float32Array;
  private readonly buffer: T.InstancedInterleavedBuffer;
  private readonly frustum = new T.Frustum();
  private readonly vp = new T.Matrix4();

  private constructor(
    private api: Visibility,
    records: number[],
  ) {
    this.count = records.length / stride;
    if (
      !Number.isInteger(this.count) ||
      !this.count ||
      this.count > api.capacity()
    )
      throw RangeError("Invalid box batch size");
    const memory = api.memory.buffer;
    new Float32Array(memory, api.input(), records.length).set(records);
    this.planes = new Float32Array(memory, api.frustum(), 24);
    const packed = new Float32Array(memory, api.output(), records.length);
    this.buffer = new T.InstancedInterleavedBuffer(packed, stride).setUsage(
      T.DynamicDrawUsage,
    );
    const cube = new T.BoxGeometry();
    this.geometry.setIndex(cube.index);
    for (const name of ["position", "normal"])
      this.geometry.setAttribute(name, cube.getAttribute(name));
    const attribute = (name: string, size: number, offset: number) =>
      this.geometry.setAttribute(
        name,
        new T.InterleavedBufferAttribute(this.buffer, size, offset),
      );
    attribute("center", 3, 0);
    attribute("extent", 3, 3);
    attribute("surface", 4, 6);
    attribute("kind", 1, 10);
  }

  update(camera: T.Camera) {
    camera.updateMatrixWorld();
    this.vp.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    this.frustum.setFromProjectionMatrix(this.vp);
    this.frustum.planes.forEach(({ normal, constant }, i) => {
      normal.toArray(this.planes, 4 * i);
      this.planes[4 * i + 3] = constant;
    });
    const n = this.api.cull(this.count);
    this.geometry.instanceCount = n;
    this.buffer.clearUpdateRanges();
    if (n) {
      this.buffer.addUpdateRange(0, n * stride);
      this.buffer.needsUpdate = true;
    }
    return n;
  }
}
