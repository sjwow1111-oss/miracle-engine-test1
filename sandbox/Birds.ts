import * as T from "three";
import { Geometry, Point } from "./Geometry";

// The rest pose faces +Z. Forearm, primaries and tail are separate shapes.
// Categories 1 and 2 mark the left and right moving wings.
function bird(species: number) {
  const g = new Geometry();
  const magpie = species === 0,
    small = species === 2;
  const body = small ? 0x9c6942 : 0x1a2025,
    head = small ? 0x6a4537 : 0x151c23;
  const flight = magpie ? 0x1c3943 : small ? 0x513c2a : 0x23252c;
  const oval = (p: Point, r: Point, color: number, kind = 0) => {
    g.add(new T.SphereGeometry(1, 9, 6).scale(...r), p, color, kind);
  };
  oval([0, 0, 0], [0.073, 0.076, 0.17], body);
  oval(
    [0, -0.029, 0.02],
    [0.072, 0.06, 0.13],
    magpie ? 0xf2efe6 : small ? 0xe2c29b : body,
  );
  oval([0, 0.047, 0.131], [0.062, 0.064, 0.073], head);
  g.add(
    new T.ConeGeometry(0.029, small ? 0.053 : 0.094, 7).rotateX(Math.PI / 2),
    [0, 0.04, small ? 0.209 : 0.236],
    0x231d15,
    0,
  );
  for (const s of [-1, 1]) {
    oval([0.055 * s, 0.057, 0.152], [0.009, 0.01, 0.011], 0x111111);
    oval([0.034 * s, -0.035, 0], [0.008, 0.013, 0.092], 0x131314);
    const k = s === 1 ? 1 : 2;
    oval(
      [s * 0.154, 0.022, 0.02],
      [0.153, 0.024, 0.096],
      magpie ? 0xeeeadd : body,
      k,
    );
    oval([s * 0.269, 0.027, 0.019], [0.103, 0.021, 0.079], flight, k);
    for (let j = 0; j < 9; j++) {
      const feather = new T.SphereGeometry(1, 6, 4)
        .scale(0.149 - 0.002 * j, 0.009, 0.021)
        .rotateY(s * (j * 0.102 - 0.086));
      g.add(
        feather,
        [s * (0.383 - 0.015 * j), 0.027 - j * 0.001, 0.069 - j * 0.022],
        j > 3 && magpie && j < 8 ? 0xb8bdb8 : flight,
        k,
      );
    }
  }
  for (let j = -2; j < 3; j++) {
    const len = magpie ? 0.185 : small ? 0.092 : 0.109;
    g.add(
      new T.SphereGeometry(1, 6, 4)
        .scale(0.025, 0.009, len)
        .rotateY(j * 0.107)
        .rotateX(-0.093),
      [-j * 0.017, 0, -len - 0.074],
      flight,
      0,
    );
  }
  return g.finish();
}

const vertexShader = `
precision highp float;
uniform mat4 viewMatrix,projectionMatrix;
uniform float time;
uniform int species;
in vec3 position,normal;
in float kind;
in vec4 surface;
out vec3 pigment;
void main(){
  float id=float(gl_InstanceID);
  float group=float(species);
  float speed=species==0?.23:species==1?.156:.33;
  float phase=time*speed+id*(species==2?.098:1.76)+group*1.9;
  float radius=species==1?19.-id:species==0?12.+id*1.4:7.6+sin(id*2.)*2.;
  float h=species==2?5.4+sin(id)*.54:8.3+id*1.44;
  vec3 center=vec3(radius*cos(phase),h+1.53*sin(phase*2.+id),
                   -36.4+radius*.51*sin(phase)+sin(id+group)*2.);
  vec3 f=normalize(vec3(-radius*sin(phase),3.06*cos(phase*2.+id),radius*.51*cos(phase)));
  vec3 right=normalize(cross(vec3(0.,1.,0.),f));
  vec3 up=cross(f,right);
  vec3 p=position;
  if(kind>.5){
    float glide=smoothstep(-.87,.24,sin(2.32*phase+id));
    float beat=time*(species==2?56.:species==1?20.:27.)+id*4.;
    float angle=.14+glide*(.76*sin(beat-abs(p.x)*1.22)+.11);
    p.y+=abs(p.x)*sin(angle);
    p.x*=cos(angle);
    p.z+=abs(p.x)*cos(beat)*.047*glide;
  }
  mat2 bank=mat2(.978,-.207,.207,.978);
  p.xy=bank*p.xy;
  vec3 world=center+mat3(right,up,f)*p*(species==2?.35:species==1?1.36:.96);
  pigment=surface.rgb*(.52+.31*normal.y)+vec3(.0016,.002,.003)*length((viewMatrix*vec4(center,1.)).xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
export class Birds {
  readonly group = new T.Group();
  private time = { value: 0 };
  private meshes: T.Mesh<T.InstancedBufferGeometry, T.RawShaderMaterial>[] = [];
  constructor() {
    [4, 3, 11].forEach((n, i) => {
      const source = bird(i);
      const geometry = new T.InstancedBufferGeometry();
      for (const [name, attr] of Object.entries(source.attributes))
        geometry.setAttribute(name, attr);
      geometry.setIndex(source.index);
      geometry.instanceCount = n;
      // A per-instance attribute gives Three the instance capacity.
      geometry.setAttribute(
        "id",
        new T.InstancedBufferAttribute(new Float32Array(n), 1),
      );
      const material = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader,
        uniforms: { time: this.time, species: { value: i } },
        fragmentShader:
          "precision highp float; in vec3 pigment;out vec4 result; void main(){result=vec4(pigment,0.);}",
      });
      const m = new T.Mesh(geometry, material);
      m.frustumCulled = false;
      this.meshes.push(m);
      this.group.add(m);
    });
  }
  update(seconds: number) {
    this.time.value = seconds;
  }
  dispose() {
    for (const m of this.meshes) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}
