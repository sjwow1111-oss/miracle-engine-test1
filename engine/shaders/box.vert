precision highp float;
uniform mat4 projectionMatrix, viewMatrix;
in vec3 position, normal, center, extent;
in vec4 surface;
out vec3 world, N;
out vec4 material;
void main(){
  world = center + extent * position;
  N = normal; // axis aligned boxes with strictly positive extents
  material = surface;
  gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
}
