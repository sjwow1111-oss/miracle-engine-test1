import * as T from "three";
import { Reflection } from "./Reflection";
import { Batch } from "./Batch";
import propVertex from "./shaders/props.vert?raw";
import vertexShader from "./shaders/box.vert?raw";
import { surfaceNoise } from "./Noise";
import surface from "./shaders/surface.glsl?raw";
import lighting from "./shaders/light.frag?raw";
import probes from "./shaders/probes.glsl?raw";
import bake from "./shaders/bake.frag?raw";
import output from "./shaders/output.frag?raw";
import scatter from "./shaders/scatter.frag?raw";

type StaticMesh = T.Mesh<T.BufferGeometry, T.RawShaderMaterial>;
type Screen = T.Mesh<T.PlaneGeometry, T.RawShaderMaterial>;
export interface Actors {
  group: T.Group;
  update: (camera: T.Camera, seconds: number) => void;
  dispose: () => void;
}
interface World {
  pool: T.BufferGeometry;
  hall: T.BufferGeometry;
  rooms: T.BufferGeometry;
  farm: T.BufferGeometry;
  grove: T.BufferGeometry;
  paint: T.Texture;
  leaves: T.Texture;
  actors: (vp: T.Matrix4, depth: T.Texture) => Actors;
}
const screenVertex =
  "in vec3 position; in vec2 uv; out vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position,1.);}";
function screen(
  fragmentShader: string,
  uniforms: Record<string, T.IUniform>,
): Screen {
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      depthTest: false,
      depthWrite: false,
      vertexShader: screenVertex,
      fragmentShader,
      uniforms,
    }),
  );
  quad.frustumCulled = false;
  return quad;
}

function sunlight(
  direction: T.Vector3,
  center: T.Vector3,
  width: number,
  height: number,
  wide: boolean,
) {
  const camera = new T.OrthographicCamera(
    -width / 2,
    width / 2,
    height / 2,
    -height / 2,
    0.1,
    wide ? 185 : 110,
  );
  camera.position.copy(center).addScaledVector(direction, wide ? 94 : 53);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const vp = new T.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const depth = new T.DepthTexture(2048, 2048, T.UnsignedIntType);
  if (wide) {
    depth.compareFunction = T.LessEqualCompare;
    depth.minFilter = depth.magFilter = T.LinearFilter;
  }
  const target = new T.WebGLRenderTarget(2048, 2048, {
    depthTexture: depth,
    format: wide ? T.RedFormat : T.RGBAFormat,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  return { camera, vp, target, depth, projectedArea: width * height };
}

export class Renderer {
  readonly gpu: T.WebGLRenderer;
  readonly hdr: boolean;
  readonly gi = { value: true };
  readonly wet = { value: true };
  readonly torch = { value: false };
  readonly weathering = { value: true };
  readonly debug = { value: 0 };

  private scene = new T.Scene();
  private actors: Actors;
  private frustum = new T.Frustum();
  private viewProjection = new T.Matrix4();
  private wetBounds = new T.Box3(
    new T.Vector3(-7, -0.06, -14),
    new T.Vector3(7, 0.01, 10.85),
  );
  private farm: StaticMesh;
  private staticPasses: {
    mesh: StaticMesh;
    depth: T.RawShaderMaterial;
    wide: T.RawShaderMaterial;
    lit: T.RawShaderMaterial;
  }[] = [];
  private noise = surfaceNoise();
  private size = new T.Vector2();
  private mirrorPass = { value: false };
  private hasMirror = { value: false };
  private reflected = { value: null as T.Texture | null };
  private indoors = { value: 1 };
  private hasScatter = { value: true };
  private torchDirection = { value: new T.Vector3() };
  private cameraWorld = { value: new T.Matrix4() };
  private inverseProjection = { value: new T.Matrix4() };
  private sun = new T.Vector3(-30, 14.1, -18).normalize();
  private near = sunlight(this.sun, new T.Vector3(0, 3, -4), 46, 35, false);
  private far = sunlight(this.sun, new T.Vector3(0, 3, -21), 115, 79, true);
  private atlas: T.WebGLRenderTarget;
  private fog = new T.WebGLRenderTarget(1, 1, {
    format: T.RGFormat,
    depthBuffer: false,
  });
  private frame: T.WebGLRenderTarget;
  private reflection: Reflection;
  private gather: Screen;
  private scatter: Screen;
  private quad: Screen;
  private shadowsDirty = true;
  private probesDirty = true;
  private lastWet = true;
  private lastWeathering = true;

  constructor(
    canvas: HTMLCanvasElement,
    readonly batch: Batch,
    private world: World,
  ) {
    this.gpu = new T.WebGLRenderer({
      canvas,
      powerPreference: "high-performance",
    });
    this.gpu.info.autoReset = false;
    this.hdr = this.gpu.extensions.has("EXT_color_buffer_float");
    const type = this.hdr ? T.HalfFloatType : T.UnsignedByteType;
    this.frame = new T.WebGLRenderTarget(1, 1, {
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
      type,
    });
    this.reflection = new Reflection(type);
    this.atlas = new T.WebGLRenderTarget(12 * 6, 17 * 6, {
      type,
      depthBuffer: false,
    });

    this.gather = screen(bake.replace("// PROBES", probes), {
      depthMap: { value: this.near.depth },
      surfaces: { value: this.near.target.texture },
      inverseLightVP: { value: this.near.vp.clone().invert() },
      projectedArea: { value: this.near.projectedArea },
    });

    const maps = {
      noiseMap: { value: this.noise },
      paintMap: { value: world.paint },
      leafMap: { value: world.leaves },
      weathering: this.weathering,
      wet: this.wet,
    };
    const shadow = {
      lightVP: { value: this.near.vp },
      shadowMap: { value: this.near.depth },
    };
    const lit = {
      ...maps,
      ...shadow,
      farVP: { value: this.far.vp },
      farMap: { value: this.far.depth },
      gi: this.gi,
      atlas: { value: this.atlas.texture },
      mirrorPass: this.mirrorPass,
      hasMirror: this.hasMirror,
      reflected: this.reflected,
      resolution: { value: this.size },
      sun: { value: this.sun },
      debugView: this.debug,
      torch: this.torch,
      torchDirection: this.torchDirection,
      indoors: this.indoors,
    };
    const depthFragment = `precision highp float;
      in vec4 material;
      in vec3 world, N;
      uniform bool wet;
      out vec4 c;
      ${surface}
      ${probes}
      void main(){
        if(category==9) discard;
        vec3 color=surfaceAt(world,N,material).albedo;
        if(wet && category==2 && N.y>.99)color*=1.-.67*wetness(world.xz);
        c=vec4(color,axisIndex(N)/5.);
      }`;
    const depthOnly = `precision highp float;
      flat in int category;
      in vec3 local;
      uniform sampler2D leafMap;
      void main(){
        if(category==9 || (category==11 && texture(leafMap,local.xy).a<.26))discard;
      }`;
    const add = (
      geometry: T.BufferGeometry,
      vert = propVertex,
      both = false,
    ) => {
      const common = {
        glslVersion: T.GLSL3,
        vertexShader: vert,
        side: both ? T.DoubleSide : T.FrontSide,
      };
      const material = new T.RawShaderMaterial({
        ...common,
        fragmentShader: lighting.replace("// SURFACE", surface + probes),
        uniforms: lit,
      });
      const depth = new T.RawShaderMaterial({
        ...common,
        fragmentShader: depthFragment,
        uniforms: maps,
      });
      const wide = new T.RawShaderMaterial({
        ...common,
        fragmentShader: depthOnly,
        uniforms: maps,
        colorWrite: false,
      });
      if (geometry !== batch.geometry) geometry.computeBoundingBox();
      const mesh = new T.Mesh(geometry, material);
      this.staticPasses.push({ mesh, depth, wide, lit: material });
      this.scene.add(mesh);
      return mesh;
    };
    add(batch.geometry, vertexShader).frustumCulled = false;
    add(world.hall);
    add(world.pool);
    add(world.rooms);
    this.farm = add(world.farm, propVertex, true);
    add(world.grove, propVertex, true);
    this.actors = world.actors(this.far.vp, this.far.depth);
    this.scene.add(this.actors.group);

    const cameraData = {
      depth: { value: this.frame.depthTexture },
      inverseProjection: this.inverseProjection,
      cameraWorld: this.cameraWorld,
      noiseMap: { value: this.noise },
    };
    this.scatter = screen(scatter, { ...cameraData, ...shadow });
    this.quad = screen(output, {
      ...cameraData,
      frame: { value: this.frame.texture },
      sun: { value: this.sun },
      hdr: { value: this.hdr },
      debugView: this.debug,
      scatter: { value: this.fog.texture },
      hasScatter: this.hasScatter,
      indoors: this.indoors,
    });
    canvas.addEventListener("webglcontextrestored", this.invalidate);
  }

  private invalidate = () => {
    this.shadowsDirty = true;
  };
  resize(width: number, height: number, quality = 1) {
    const scale =
      Math.min(devicePixelRatio, 1.5, Math.sqrt(1843200 / (width * height))) *
      quality;
    const w = Math.max(1, Math.floor(width * scale)),
      h = Math.max(1, Math.floor(height * scale));
    this.gpu.setSize(w, h, false);
    this.size.set(w, h);
    this.frame.setSize(w, h);
    this.fog.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    this.reflection.resize(w, h);
  }

  private cacheLight(camera: T.Camera) {
    // Evaluate each static light view once. Only the near map carries surface
    // data for the GI bake. A material change does not move outdoor shadows.
    if (
      this.shadowsDirty ||
      this.lastWeathering !== this.weathering.value ||
      this.lastWet !== this.wet.value
    ) {
      for (const { mesh } of this.staticPasses) mesh.visible = true;
      this.actors.group.visible = false;
      this.lastWet = this.wet.value;
      this.lastWeathering = this.weathering.value;
      for (const light of this.shadowsDirty
        ? [this.far, this.near]
        : [this.near]) {
        for (const item of this.staticPasses)
          item.mesh.material = light === this.far ? item.wide : item.depth;
        this.batch.update(light.camera);
        this.gpu.setRenderTarget(light.target);
        this.gpu.render(this.scene, light.camera);
      }
      for (const item of this.staticPasses) item.mesh.material = item.lit;
      this.shadowsDirty = false;
      this.probesDirty = true;
    }
    if (
      this.probesDirty &&
      this.gi.value &&
      (this.debug.value === 0 || this.debug.value === 3)
    ) {
      this.gpu.setRenderTarget(this.atlas);
      this.gpu.render(this.gather, camera);
      this.probesDirty = false;
    }
  }

  draw(camera: T.Camera, seconds: number) {
    this.gpu.info.reset();
    this.cacheLight(camera);
    camera.updateMatrixWorld();
    camera.getWorldDirection(this.torchDirection.value);
    this.cameraWorld.value.copy(camera.matrixWorld);
    this.inverseProjection.value.copy(camera.projectionMatrixInverse);
    const { x, z } = camera.position;
    const roomEdge = Math.max(Math.abs(x) - 11, z - 16, -24 - z);
    this.indoors.value = 1 - T.MathUtils.smoothstep(roomEdge, -1.4, 1.3);
    this.hasScatter.value = roomEdge < 0 && this.debug.value === 0;
    this.reflected.value = null;
    this.actors.group.visible = false;
    this.viewProjection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    this.frustum.setFromProjectionMatrix(this.viewProjection);
    this.hasMirror.value =
      this.wet.value &&
      !this.debug.value &&
      roomEdge < 0 &&
      this.frustum.intersectsBox(this.wetBounds);
    if (this.hasMirror.value) {
      // Visibility for the virtual camera is independent of the main view.
      for (const { mesh } of this.staticPasses)
        mesh.visible = mesh !== this.farm;
      const mirror = this.reflection;
      mirror.update(camera);
      this.batch.update(mirror.camera);
      this.gpu.setRenderTarget(mirror.target);
      this.gpu.setClearColor(0xfff5d4);
      this.mirrorPass.value = true;
      this.gpu.render(this.scene, mirror.camera);
      this.mirrorPass.value = false;
      this.reflected.value = mirror.target.texture;
    }
    // When looking out through the annex, cull the room behind the viewer
    // using its actual bounds. Keep props visible through an open doorway.
    for (const { mesh } of this.staticPasses) {
      const box = mesh.geometry.boundingBox;
      mesh.visible = !box || this.frustum.intersectsBox(box);
    }
    this.farm.visible = z < -15.6 || roomEdge >= 0;
    this.actors.group.visible = this.farm.visible && !this.debug.value;
    if (this.actors.group.visible) this.actors.update(camera, seconds);
    const visible = this.batch.update(camera);
    this.gpu.setRenderTarget(this.frame);
    this.gpu.setClearColor(0, 0);
    this.gpu.render(this.scene, camera);
    if (this.hasScatter.value) {
      this.gpu.setRenderTarget(this.fog);
      this.gpu.render(this.scatter, camera);
    }
    this.gpu.setRenderTarget(null);
    this.gpu.render(this.quad, camera);
    return visible;
  }

  dispose() {
    this.gpu.domElement.removeEventListener(
      "webglcontextrestored",
      this.invalidate,
    );
    for (const item of this.staticPasses) {
      item.mesh.geometry.dispose();
      item.lit.dispose();
      item.depth.dispose();
      item.wide.dispose();
    }
    for (const q of [this.quad, this.scatter, this.gather]) {
      q.geometry.dispose();
      q.material.dispose();
    }
    for (const t of [
      this.frame,
      this.fog,
      this.atlas,
      this.near.target,
      this.far.target,
      this.reflection.target,
      this.noise,
      this.world.paint,
      this.world.leaves,
    ])
      t.dispose();
    this.actors.dispose();
    this.gpu.dispose();
  }
}
