precision highp float;
in vec2 uv0;
uniform highp sampler2D depth,shadowMap;
uniform sampler2D noiseMap;
uniform mat4 inverseProjection,cameraWorld,lightVP;
out vec4 result;

void main(){
  float z=texture(depth,uv0).x;
  vec4 p=inverseProjection*vec4(uv0*2.-1.,z*2.-1.,1.);
  vec3 ray=mat3(cameraWorld)*(p.xyz/p.w);
  float len=min(length(ray),34.);
  vec3 eye=cameraWorld[3].xyz;
  vec3 dir=normalize(ray);
  // Clip the integral to the building. The directional-light projection is
  // orthographic so the loop advances in shadow coordinates directly.
  vec3 exitDistance=(mix(vec3(-11.,0.,-24.),vec3(11.,11.,16.),step(0.,dir))-eye)/
      (dir+vec3(1.e-7));
  len=max(0.,min(len,min(exitDistance.x,min(exitDistance.y,exitDistance.z))));
  vec3 start=(lightVP*vec4(eye,1.)).xyz*.5+.5;
  vec3 stepUV=mat3(lightVP)*dir*len*(.5/18.);
  float jitter=texelFetch(noiseMap,ivec2(gl_FragCoord.xy)%256,0).r;
  vec3 q=start+stepUV*jitter;
  float sun=0.;
  for(int i=0;i<18;i++){
    sun+=step(q.z-.00017,texture(shadowMap,q.xy).x);
    q+=stepUV;
  }
  result=vec4(sun/18.*(1.-exp(-len*.013))*3.,len/34.,0.,1.);
}
