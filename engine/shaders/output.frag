precision highp float;
uniform sampler2D frame;
uniform bool hdr;
uniform int debugView;
in vec2 uv0;
out vec4 result;
void main(){
  vec3 x = texture(frame,uv0).rgb;
  if(hdr && debugView==0)
    x = clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
  vec3 srgb = mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(vec3(.0031308),x));
  result=vec4(debugView==0 ? srgb : x,1.);
}
