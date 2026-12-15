precision highp float;
uniform sampler2D frame,noiseMap,scatter;
uniform highp sampler2D depth;
uniform mat4 inverseProjection,cameraWorld;
uniform vec3 sun;
uniform float indoors;
uniform bool hdr,hasScatter;
uniform int debugView;
in vec2 uv0;
out vec4 result;

vec3 positionAt(vec2 uv,float z){
  vec4 p=inverseProjection*vec4(uv*2.-1.,z*2.-1.,1.);
  return p.xyz/p.w;
}

float contact(vec3 p,vec3 n){
  vec2 texel=1./vec2(textureSize(depth,0));
  float radius=clamp(.2/(-p.z*inverseProjection[1][1]),texel.y*3.,.082);
  float occ=0.;
  vec2 dir=vec2(.866,.5);
  for(int i=0;i<5;i++){
    dir=mat2(.362,.932,-.932,.362)*dir;
    vec2 offset=dir*radius*vec2(texel.x/texel.y,1.)*(float(i)+1.)*.2;
    for(int j=-1;j<=1;j+=2){
      vec2 uv=uv0+offset*float(j);
      vec3 d=positionAt(uv,texture(depth,uv).x)-p;
      float len=max(length(d),.001);
      occ+=max(0.,dot(n,d)/len-.07)*(1.-smoothstep(.05,.53,len));
    }
  }
  return 1.-min(.77,occ*.239);
}

float valueAt(vec2 p){
  vec2 q=fract(p);
  return textureLod(noiseMap,(floor(p)+.5+q*q*(3.-2.*q))/256.,0.).x;
}
float landscape(vec2 p){
  return .51*valueAt(p)+.26*valueAt(p*2.17)+.13*valueAt(p*4.31)+.06*valueAt(p*9.7)+.04*valueAt(p*29.);
}

vec3 sky(vec3 dir){
  float mu=clamp(dot(dir,sun),0.,1.);
  float h=max(dir.y,0.);
  vec3 x=mix(vec3(1.39,1.43,1.24),vec3(.074,.317,.65),smoothstep(0.,.7,h));
  vec2 uv=dir.xz/(.048+h)*1.82;
  float cloud=smoothstep(.54,.74,landscape(uv));
  x=mix(x,vec3(2.,1.86,1.55),cloud*.81);
  x+=vec3(1.,.691,.279)*(.68*pow(mu,7.)+3.*pow(mu,94.)+11.*smoothstep(.99977,.99991,mu));
  // Directional ridgelines stay continuous across the azimuth seam.
  if(dir.y<.38){
    vec2 q=normalize(dir.xz+vec2(.00001));
    for(int i=0;i<3;i++){
      float f=float(i);
      float ridge=(.053+.32*landscape(q*(3.1+f*.9)+f*17.))*(1.-f*.273);
      float pines=valueAt(q*610.)*.009;
      vec3 mountain=mix(vec3(.42,.59,.68),vec3(.104,.188,.153),f*.5)
                   +vec3(.29,.23,.18)*mu+max(0.,ridge-h)*vec3(1.4,1.36,1.);
      x=mix(x,mountain,1.-smoothstep(ridge-.005,ridge+.002,h-pines));
    }
  }
  return x;
}

float sunlight(float len){
  vec2 texel=.62/vec2(textureSize(scatter,0));
  float light=0.,weight=0.;
  for(int i=0;i<4;i++){
    vec2 o=vec2((i&1)*2-1,(i>>1)*2-1);
    vec2 q=texture(scatter,uv0+texel*o).rg;
    float w=.04+1.-smoothstep(.1,1.75,abs(q.y*34.-len));
    light+=q.x*w;
    weight+=w;
  }
  return light/(weight*3.);
}
// Local edge filter. Blend along the high-contrast axis only where the
// center is an isolated bright or dark sample, preserving broad tile seams.
vec3 resolveEdge(vec3 c){
  vec2 stepUV=1./vec2(textureSize(frame,0));
  vec3 a=texture(frame,uv0+vec2(stepUV.x,0.)).rgb;
  vec3 b=texture(frame,uv0-vec2(stepUV.x,0.)).rgb;
  vec3 d=texture(frame,uv0+vec2(0.,stepUV.y)).rgb;
  vec3 e=texture(frame,uv0-vec2(0.,stepUV.y)).rgb;
  vec3 w=vec3(.25,.6,.15);
  float center=dot(c,w);
  vec2 diff=vec2(dot(a+b,w),dot(d+e,w))*.5-center;
  float edge=max(abs(diff.x),abs(diff.y));
  float blend=.34*smoothstep(.14,.65,edge/(.034+center));
  vec3 along=abs(diff.x)>abs(diff.y)?a+b:d+e;
  return mix(c,along*.5,blend);
}

void main(){
  vec3 x=texture(frame,uv0).rgb;
  if(debugView!=0){result=vec4(x,1.);return;}
  float z=texture(depth,uv0).r;
  vec3 p=positionAt(uv0,z);
  vec3 normal=cross(dFdx(p),dFdy(p));
  normal/=max(length(normal),1.e-10);
  vec3 dir=normalize(mat3(cameraWorld)*p);
  if(z>=1.) x=sky(dir);
  else {
    x=resolveEdge(x);
    if(-p.z<32.) x*=mix(contact(p,normal),1.,smoothstep(17.,32.,-p.z));
  }
  if(hasScatter) x+=vec3(1.21,.762,.32)*sunlight(length(p))*indoors*
      (.92+1.42*pow(max(dot(dir,sun),0.),5.));
  vec2 edge=uv0-.5;
  x*=mix(.77,1.12,indoors)*(1.-mix(.47,.95,indoors)*dot(edge,edge));
  if(hdr) x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
  vec3 srgb=mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(vec3(.0031308),x));
  result=vec4(srgb,1.);
}
