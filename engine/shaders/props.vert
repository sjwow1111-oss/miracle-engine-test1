precision highp float;
uniform mat4 projectionMatrix, viewMatrix;
in vec3 position, normal;
in vec2 uv;
in vec4 surface;
in float kind;
flat out int category;
out vec3 local, halfSize, world, N;
out vec4 material;
void main(){
  world=position;
  N=normal;
  local=vec3(uv,0.);
  halfSize=vec3(1.);
  category=int(kind);
  material=surface;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
