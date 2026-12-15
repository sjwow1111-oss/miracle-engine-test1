precision highp float;
uniform sampler2D frame, noiseMap;
uniform highp sampler2D depth;
uniform mat4 inverseProjection, cameraWorld;
uniform vec3 sun;
uniform bool hdr;
uniform int debugView;
in vec2 uv0;
out vec4 result;

vec3 positionAt(vec2 uv,float z){
  vec4 p=inverseProjection*vec4(uv*2.-1.,z*2.-1.,1.);
  return p.xyz/p.w;
}

// Short-range screen-space occlusion. Sample opposite pairs so a surface
// sloping toward the camera does not darken its own far edge.
float contact(vec3 p,vec3 n){
  vec2 texel=1./vec2(textureSize(depth,0));
  float radius=clamp(.19/(-p.z*inverseProjection[1][1]),texel.y*3.,.082);
  float occ=0.;
  vec2 dir=vec2(.866,.5);
  for(int i=0;i<8;i++){
    dir=mat2(.362,.932,-.932,.362)*dir;
    vec2 offset=dir*radius*vec2(texel.x/texel.y,1.)*(float(i)+1.)*.125;
    for(int j=-1;j<=1;j+=2){
      vec2 uv=uv0+offset*float(j);
      vec3 d=positionAt(uv,texture(depth,uv).x)-p;
      float len=max(length(d),.001);
      occ+=max(0.,dot(n,d)/len-.07)*(1.-smoothstep(.05,.53,len));
    }
  }
  return 1.-min(.76,occ*.155);
}

// Distant canopy beyond the windows, projected onto the exterior side planes.
vec3 exterior(vec3 dir){
  vec3 eye=cameraWorld[3].xyz;
  vec2 p=eye.zy+dir.zy*(19.-sign(dir.x)*eye.x)/max(abs(dir.x),.01);
  float crown=texture(noiseMap,p*.002).r*.54+texture(noiseMap,p*.011).g*.23
    +texture(noiseMap,p*.063).b*.13+texture(noiseMap,p*.18).r*.1;
  float leaf=smoothstep(.42,.63,crown+.058*(6.-p.y));
  float haze=pow(max(0.,dot(dir,sun)),12.);
  return mix(vec3(2.5,2.36,2.04),vec3(.16,.205,.076),leaf)+haze*vec3(2.,1.35,.48);
}

void main(){
  vec3 x=texture(frame,uv0).rgb;
  if(debugView!=0){result=vec4(x,1.);return;}
  float z=texture(depth,uv0).r;
  vec3 p=positionAt(uv0,z);
  vec3 normal=cross(dFdx(p),dFdy(p));
  normal/=max(length(normal),1.e-10);
  if(z>=1.) x=exterior(normalize(mat3(cameraWorld)*p));
  else {
    x*=contact(p,normal);
    vec2 stepUV=1./vec2(textureSize(frame,0));
    float light=0.,weight=0.;
    for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
      vec2 uv=uv0+vec2(i,j)*stepUV*1.45;
      float d=texture(depth,uv).x;
      float w=1.-smoothstep(.08,.64,abs(positionAt(uv,d).z-p.z));
      light+=w*min(texture(frame,uv).a,.35);
      weight+=w;
    }
    x+=vec3(.91,.54,.208)*light/max(weight,.001);
  }
  vec2 edge=uv0-.5;
  x*=1.-.82*dot(edge,edge);
  if(hdr) x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
  vec3 srgb = mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(vec3(.0031308),x));
  result=vec4(srgb,1.);
}
