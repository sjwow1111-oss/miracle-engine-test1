import { Reflection } from "./Reflection";
import * as T from "three";
import { Batch } from "./Batch";
import propVertex from "./shaders/props.vert?raw";
import vertexShader from "./shaders/box.vert?raw";
import { surfaceNoise } from "./Noise";
import surface from "./shaders/surface.glsl?raw";
import lighting from "./shaders/light.frag?raw";
import probes from "./shaders/probes.glsl?raw";
import bake from "./shaders/bake.frag?raw";
import output from "./shaders/output.frag?raw";

const screenVertex =
  "in vec3 position; in vec2 uv; out vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position,1.);}";
export class Renderer {
  private readonly scene = new T.Scene();
  private readonly props: T.Mesh<T.BufferGeometry, T.RawShaderMaterial>;
  private readonly propDepth: T.RawShaderMaterial;
  readonly gi = { value: true };
  private readonly atlas: T.WebGLRenderTarget;
  private readonly gather: T.Mesh<T.PlaneGeometry, T.RawShaderMaterial>;
  private probesDirty = true;
  private lastWeathering = true;
  private lastWet = true;
  readonly gpu: T.WebGLRenderer;
  readonly hdr: boolean;
  readonly wet = { value: true };
  private readonly reflection: Reflection;
  private readonly mirrorPass = { value: false };
  private readonly reflected = { value: null as T.Texture | null };
  private readonly size = new T.Vector2();
  readonly weathering = { value: true };
  private readonly noise = surfaceNoise();
  readonly debug = { value: 0 };
  private readonly frame: T.WebGLRenderTarget;
  private readonly depth = new T.WebGLRenderTarget(2048, 2048, {
    depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType),
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  private readonly sun = new T.OrthographicCamera(-22, 22, 22, -22, 0.1, 90);
  private readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.RawShaderMaterial>;
  private readonly quad: T.Mesh<T.PlaneGeometry, T.RawShaderMaterial>;
  private readonly depthMaterial = new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    vertexShader,
    uniforms: {
      noiseMap: { value: this.noise },
      weathering: this.weathering,
      wet: this.wet,
    },
    fragmentShader: `precision highp float;
      in vec4 material;
      in vec3 world, N;
      uniform bool wet;
      out vec4 c;
      ${surface}
      ${probes}
      void main(){
        vec3 color = surfaceAt(world,N,material).albedo;
        if(wet && category==2 && N.y>.99) color *= 1.-.67*wetness(world.xz);
        c=vec4(color,axisIndex(N)/5.);
      }`,
  });
  private shadowDirty = true;

  constructor(
    canvas: HTMLCanvasElement,
    readonly batch: Batch,
    assets: T.BufferGeometry,
  ) {
    this.gpu = new T.WebGLRenderer({ canvas });
    this.gpu.info.autoReset = false;
    this.gpu.setClearColor(0xfff5d4);
    this.hdr = this.gpu.extensions.has("EXT_color_buffer_float");
    this.frame = new T.WebGLRenderTarget(1, 1, {
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
      type: this.hdr ? T.HalfFloatType : T.UnsignedByteType,
    });
    this.reflection = new Reflection(this.frame.texture.type);
    this.sun.position.set(-30, 14.1, -18);
    this.sun.lookAt(0, 0, 0);
    this.sun.updateMatrixWorld();
    const lightVP = new T.Matrix4().multiplyMatrices(
      this.sun.projectionMatrix,
      this.sun.matrixWorldInverse,
    );
    this.atlas = new T.WebGLRenderTarget(12 * 6, 17 * 6, {
      type: this.frame.texture.type,
      depthBuffer: false,
    });
    this.gather = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        depthTest: false,
        depthWrite: false,
        vertexShader: screenVertex,
        fragmentShader: bake.replace("// PROBES", probes),
        uniforms: {
          depthMap: { value: this.depth.depthTexture },
          surfaces: { value: this.depth.texture },
          inverseLightVP: { value: lightVP.clone().invert() },
          projectedArea: {
            value:
              (this.sun.right - this.sun.left) *
              (this.sun.top - this.sun.bottom),
          },
        },
      }),
    );
    this.gather.frustumCulled = false;
    this.mesh = new T.Mesh(
      batch.geometry,
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader,
        fragmentShader: lighting.replace("// SURFACE", surface + probes),
        uniforms: {
          gi: this.gi,
          atlas: { value: this.atlas.texture },
          mirrorPass: this.mirrorPass,
          reflected: this.reflected,
          resolution: { value: this.size },
          wet: this.wet,
          noiseMap: { value: this.noise },
          weathering: this.weathering,
          sun: { value: this.sun.position.clone().normalize() },
          lightVP: { value: lightVP },
          shadowMap: { value: this.depth.depthTexture },
          debugView: this.debug,
        },
      }),
    );
    this.mesh.frustumCulled = false;
    const assetMaterial = (source: T.RawShaderMaterial) =>
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader: propVertex,
        fragmentShader: source.fragmentShader,
        uniforms: source.uniforms,
      });
    this.props = new T.Mesh(assets, assetMaterial(this.mesh.material));
    this.propDepth = assetMaterial(this.depthMaterial);
    this.scene.add(this.mesh, this.props);
    this.quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        depthTest: false,
        depthWrite: false,
        vertexShader: screenVertex,
        fragmentShader: output,
        uniforms: {
          frame: { value: this.frame.texture },
          depth: { value: this.frame.depthTexture },
          noiseMap: { value: this.noise },
          inverseProjection: { value: new T.Matrix4() },
          cameraWorld: { value: new T.Matrix4() },
          sun: { value: this.sun.position.clone().normalize() },
          hdr: { value: this.hdr },
          debugView: this.debug,
        },
      }),
    );
    this.quad.frustumCulled = false;
    canvas.addEventListener("webglcontextrestored", this.invalidate);
  }

  private invalidate = () => {
    this.shadowDirty = true;
  };

  resize(width: number, height: number) {
    const scale = Math.min(
      devicePixelRatio,
      1.5,
      Math.sqrt(2073600 / (width * height)),
    );
    const w = Math.max(1, Math.floor(width * scale)),
      h = Math.max(1, Math.floor(height * scale));
    this.gpu.setSize(w, h, false);
    this.frame.setSize(w, h);
    this.size.set(w, h);
    this.reflection.resize(w, h);
  }

  draw(camera: T.Camera) {
    this.gpu.info.reset();
    if (
      this.shadowDirty ||
      this.lastWeathering !== this.weathering.value ||
      this.lastWet !== this.wet.value
    ) {
      this.lastWeathering = this.weathering.value;
      this.lastWet = this.wet.value;
      // Cull from the light's viewpoint so offscreen objects can cast shadows.
      this.batch.update(this.sun);
      const material = this.mesh.material;
      const propMaterial = this.props.material;
      this.props.material = this.propDepth;
      this.mesh.material = this.depthMaterial;
      this.gpu.setRenderTarget(this.depth);
      this.gpu.render(this.scene, this.sun);
      this.mesh.material = material;
      this.props.material = propMaterial;
      this.shadowDirty = false;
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
    camera.updateMatrixWorld();
    this.reflected.value = null;
    if (
      this.wet.value &&
      !this.debug.value &&
      camera.matrixWorld.elements[13] > 0
    ) {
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
    const visible = this.batch.update(camera);
    this.gpu.setRenderTarget(this.frame);
    this.gpu.setClearColor(this.debug.value ? 0 : 0xfff5d4, 0);
    this.gpu.render(this.scene, camera);
    this.gpu.setRenderTarget(null);
    this.quad.material.uniforms.inverseProjection.value.copy(
      camera.projectionMatrixInverse,
    );
    this.quad.material.uniforms.cameraWorld.value.copy(camera.matrixWorld);
    this.gpu.render(this.quad, camera);
    return visible;
  }

  dispose() {
    this.gpu.domElement.removeEventListener(
      "webglcontextrestored",
      this.invalidate,
    );
    this.props.geometry.dispose();
    this.props.material.dispose();
    this.propDepth.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
    this.depthMaterial.dispose();
    this.reflection.target.dispose();
    this.frame.dispose();
    this.atlas.dispose();
    this.gather.geometry.dispose();
    this.gather.material.dispose();
    this.noise.dispose();
    this.depth.dispose();
    this.gpu.dispose();
  }
}
