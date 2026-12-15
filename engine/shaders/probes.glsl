// Six columns for axis-aligned face normals, six rows for height slices.
// Each tile contains 12 x 17 probe positions on the XZ plane, spaced 2 m apart.
const vec2 grid = vec2(12.,17.);
const vec3 origin = vec3(-11.,0.,-16.);
const vec3 radiance = vec3(9.,6.25,3.24);

float axisIndex(vec3 n){
  // Choose the dominant signed axis for curved and sloped surfaces.
  vec3 a = abs(n);
  if(a.x>=max(a.y,a.z)) return n.x>0. ? 0. : 1.;
  if(a.y>=a.z) return n.y>0. ? 2. : 3.;
  return n.z>0. ? 4. : 5.;
}

vec3 axisNormal(float id){
  vec3 axis = id<2. ? vec3(1,0,0) : id<4. ? vec3(0,1,0) : vec3(0,0,1);
  return mod(id,2.)==0. ? axis : -axis;
}

vec3 bounceAt(sampler2D atlas, vec3 worldPos, vec3 face){
  vec3 cell = clamp((worldPos-origin)*.5,vec3(0.),vec3(grid.x-1.,5.,grid.y-1.));
  vec2 localUV = (cell.xz+.5)/grid;
  vec2 uv = (localUV+vec2(axisIndex(face),floor(cell.y)))/6.;
  vec3 a = texture(atlas,uv).rgb;
  vec3 b = texture(atlas,uv+vec2(0.,1./6.)).rgb;
  return mix(a,b,fract(cell.y));
}
