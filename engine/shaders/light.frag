precision highp float;
in vec3 world, N;
in vec4 material;
uniform vec3 cameraPosition, sun;
uniform mat4 lightVP;
uniform highp sampler2D shadowMap;
uniform int debugView;
out vec4 result;
uniform bool mirrorPass, wet;
uniform sampler2D reflected;
uniform vec2 resolution;
// SURFACE

uniform sampler2D atlas;
uniform bool gi;

float visibility(vec3 p, float bias){
  vec3 uv = (lightVP * vec4(p,1.)).xyz * .5 + .5;
  if(any(greaterThan(abs(uv-.5),vec3(.5)))) return 1.;
  return step(uv.z-bias,texture(shadowMap,uv.xy).x);
}

float shadow(vec3 p){
  vec2 texel = 1./vec2(textureSize(shadowMap,0));
  vec3 uv = (lightVP * vec4(p+N*.023,1.)).xyz * .5 + .5;
  float sum = 0.;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++)
    sum += step(uv.z-.00045,texture(shadowMap,uv.xy+texel*vec2(i,j)).x);
  return sum/9.;
}

// Dielectric GGX with Schlick Fresnel and height-correlated Smith visibility.
vec3 brdf(vec3 n, vec3 albedo, float roughness, vec3 V, float nl){
  vec3 H = normalize(V+sun);
  float nv = max(dot(n,V),.001), nh = max(dot(n,H),0.);
  float a2 = pow(max(roughness,.12),4.);
  float d = nh*nh*(a2-1.)+1.;
  float D = a2/(3.141593*d*d);
  float G = .5/max(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2),.0001);
  float F = .04+.96*pow(1.-clamp(dot(V,H),0.,1.),5.);
  return albedo*(1.-F)/3.141593 + D*G*F;
}

void main(){
  if(mirrorPass && world.y <= .001) discard;
  Surface s = surfaceAt(world,N,material);
  vec3 V = normalize(cameraPosition-world);
  float film = 0.;
  if(wet && !mirrorPass && category==2 && N.y>.99 && cameraPosition.y>0.){
    film = wetness(world.xz);
    s.albedo *= 1.-.67*film;
    s.roughness = mix(s.roughness,.16,film);
    s.normal = normalize(mix(s.normal,N,.84*film));
  }
  float nl = max(dot(s.normal,sun),0.);
  float lit = dot(N,sun)>0. ? shadow(world) : 0.;
  vec3 sky = mix(vec3(.039,.035,.032),vec3(.176,.209,.265),N.y*.5+.5);
  vec3 bounce = gi ? bounceAt(atlas,world,N)*s.albedo : vec3(0.);
  if(debugView!=0){
    // Amplify only the isolated bounce view to reveal dim contributions.
    vec3 view = debugView==1 ? s.normal*.5+.5 : vec3(lit);
    if(debugView==3) view = clamp(4.*sqrt(max(vec3(0.),bounce)),0.,1.);
    result = vec4(view,1.);
    return;
  }
  vec3 color = sky*s.albedo+bounce;
  if(lit>0.) color += brdf(s.normal,s.albedo,s.roughness,V,nl)*radiance*nl*lit;
  // Analytic window highlights on worn steel. Broaden the frame edges
  // with roughness and suppress the highlight on oxidized patches.
  if(category==4){
    vec3 ray=reflect(-V,s.normal);
    vec2 hit=world.yz+ray.yz*(11.-world.x*sign(ray.x))/max(.01,abs(ray.x));
    float edge=abs(mod(hit.y, .55)-.275);
    float glass=smoothstep(3.8,4.4,hit.x)*(1.-smoothstep(7.5,9.,hit.x))
                *(1.-smoothstep(1.42,1.91,abs(mod(hit.y,4.)-2.)));
    float F=.13+.87*pow(1.-clamp(dot(V,s.normal),0.,1.),5.);
    color+=vec3(1.6,1.29,.92)*glass*(1.-smoothstep(.2,.29,edge)*.64)
          * F*(1.-smoothstep(.28,.74,s.roughness));
  }
  // Skip fog in the virtual view. The main pass applies fog up to the water.
  if(mirrorPass){
    result = vec4(color,1.);
    return;
  }
  if(film>0.){
    vec2 uv = gl_FragCoord.xy/resolution;
    uv.y = 1.-uv.y;
    uv += .003*(grain(world.xz*9.).rg-.5);
    float F = .02+.98*pow(1.-clamp(dot(V,s.normal),0.,1.),5.);
    color = mix(color,texture(reflected,uv).rgb,film*F);
  }
  float distanceToEye = length(cameraPosition-world);
  float transmittance = exp(-.011*distanceToEye);
  float shafts = 0.;
  float jitter = texelFetch(noiseMap,ivec2(gl_FragCoord.xy)%256,0).r;
  for(int i=0;i<20;i++)
    shafts += visibility(mix(cameraPosition,world,(float(i)+jitter)*.05),.0001);
  color = mix(vec3(.043,.044,.049),color,transmittance);
  // Keep the scattered sunlight separate so its sampling noise can be
  // filtered without blurring the actual surfaces or their reflections.
  result=vec4(color,shafts*.05*(1.-transmittance));
}
