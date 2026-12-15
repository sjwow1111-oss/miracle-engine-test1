precision highp float;
uniform highp sampler2D depthMap;
uniform sampler2D surfaces;
uniform mat4 inverseLightVP;
uniform float projectedArea;
out vec4 result;
// PROBES

void main(){
  vec2 pixel = floor(gl_FragCoord.xy);
  vec2 layer = floor(pixel/grid);
  vec2 coord = mod(pixel,grid);
  vec3 receiver = origin+2.*vec3(coord.x,layer.y,coord.y);
  vec3 face = axisNormal(layer.x);
  vec3 total = vec3(0.);
  // Deterministic low-discrepancy sequence over the orthographic light map.
  // Projected patch area already includes the incoming cosine term.
  const int samples = 1024;
  for(int i=0;i<samples;i++){
    vec2 uv = vec2((float(i)+.5)/float(samples),fract(float(i)*.618033989));
    float depth = textureLod(depthMap,uv,0.).r;
    if(depth>=1.) continue;
    vec3 samplePos = (inverseLightVP*vec4(vec3(uv,depth)*2.-1.,1.)).xyz;
    vec3 delta = samplePos-receiver;
    float d2 = max(dot(delta,delta),.0001);
    vec3 wi = delta*inversesqrt(d2);
    float incidence = dot(face,wi);
    if(incidence<=0.) continue;
    vec4 patchData = textureLod(surfaces,uv,0.);
    vec3 emitter = axisNormal(round(patchData.a*5.));
    float exitCos = max(dot(emitter,-wi),0.);
    // Finite footprint bounds the contribution from very close samples.
    total += patchData.rgb*(incidence*exitCos/max(d2,2.));
  }
  result = vec4(total*radiance*(projectedArea/(float(samples)*9.8696044)),1.);
}
