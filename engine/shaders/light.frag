precision highp float;
in vec3 world, N;
in vec4 material;
uniform vec3 cameraPosition, sun;
uniform mat4 lightVP,farVP;
uniform highp sampler2DShadow farMap;
uniform vec3 torchDirection;
uniform bool torch;
uniform float indoors;
uniform highp sampler2D shadowMap;
uniform int debugView;
out vec4 result;
uniform bool mirrorPass, hasMirror, wet;
uniform sampler2D reflected;
uniform vec2 resolution;
// SURFACE

uniform sampler2D atlas;
uniform bool gi;

float shadow(vec3 p){
  float slope=1.-clamp(dot(normalize(N),sun),0.,1.);
  vec3 coord=(lightVP*vec4(p+N*(.013+slope*.024),1.)).xyz*.5+.5;
  float edge=max(max(abs(coord.x-.5),abs(coord.y-.5)),abs(coord.z-.5));
  if(edge>.483||p.z< -24.1||abs(p.x)>11.2||p.z>16.2){
    vec3 uv=(farVP*vec4(p+N*.051,1.)).xyz*.5+.5;
    if(any(greaterThan(abs(uv-.5),vec3(.499))))return 1.;
    return texture(farMap,uv-vec3(0.,0.,.00028+slope*.00047));
  }
  vec2 texel=1./vec2(textureSize(shadowMap,0));
  float bias=.00017+slope*.00038;
  // Test four corners first. Extra taps only at boundaries.
  float sum=0.;
  for(int i=0;i<4;i++){
    vec2 offset=vec2((i&1)*2-1,(i>>1)*2-1);
    sum+=step(coord.z-bias,texture(shadowMap,coord.xy+offset*texel*.91).x);
  }
  if(sum==0. || sum==4.)return sum*.25;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++)
    if(i==0||j==0)sum+=step(coord.z-bias,texture(shadowMap,coord.xy+vec2(i,j)*texel).x);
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
  // Thin leaves transmit backlighting. Use the wide light map, including
  // outside the pool windows. Avoid the general lighting and GI code here.
  if(category==11 && debugView==0){
    vec3 uv=(farVP*vec4(world,1.)).xyz*.5+.5;
    float sunlit=texture(farMap,uv-vec3(0.,0.,.0014));
    float crown=smoothstep(3.8,9.8,world.y);
    vec3 skylight=mix(vec3(.14,.15,.17),vec3(.48,.55,.59),crown);
    float ndl=abs(dot(normalize(N),sun));
    vec3 leaf=s.albedo*(skylight+sunlit*vec3(1.59,1.31,.66)*(.47+.53*ndl));
    float mist=1.-exp(-.000084*dot(cameraPosition-world,cameraPosition-world));
    result=vec4(mix(leaf,vec3(.48,.59,.67),mist),1.);
    return;
  }
  float film = 0.;
  if(wet && !mirrorPass && category==2 && N.y>.99 && cameraPosition.y>0.){
    film = wetness(world.xz);
    s.albedo *= 1.-.67*film;
    s.roughness = mix(s.roughness,.16,film);
    s.normal = normalize(mix(s.normal,N,.84*film));
  }
  float indoorSurface=1.-smoothstep(0.,.44,max(abs(world.x)-10.95,max(-world.z-23.88,world.z-15.84)));
  if(world.y>10.99||category==11) indoorSurface=0.;
  float nl = max(dot(s.normal,sun),0.);
  float lit = dot(N,sun)>0. || category==11 ? shadow(world) : 0.;
  vec3 sky = mix(vec3(.039,.035,.032),vec3(.176,.209,.265),N.y*.5+.5);
  vec3 outsideSky=mix(vec3(.17,.157,.087),vec3(.36,.437,.49),N.y*.5+.5);
  sky=mix(outsideSky,sky*vec3(.79,.89,1.),indoorSurface);
  float coverage=indoorSurface*(1.-smoothstep(15.,19.,-world.z));
  vec3 bounce = gi && coverage>0. ? coverage*bounceAt(atlas,world,N)*s.albedo : vec3(0.);
  if(debugView!=0){
    // Amplify only the isolated bounce view to reveal dim contributions.
    vec3 view = debugView==1 ? s.normal*.5+.5 : vec3(lit);
    if(debugView==3) view = clamp(4.*sqrt(max(vec3(0.),bounce)),0.,1.);
    result = vec4(view,1.);
    return;
  }
  vec3 color = sky*s.albedo+bounce;
  if(lit>0.)color+=brdf(s.normal,s.albedo,s.roughness,V,nl)*radiance*nl*lit;
  if(category==9)color+=.022*s.albedo;
  if(!mirrorPass && (category==13 || (category==0 && material.a<.32))){
    // A soft horizon reflected in window glass, glazed pottery and plastic.
    vec3 r=reflect(-V,s.normal);
    float f=.046+.954*pow(1.-clamp(dot(s.normal,V),0.,1.),5.);
    float skyBand=smoothstep(.04,.2,r.y);
    float cloud=grain(r.xy*5.+r.yz*3.).y;
    float stripe=smoothstep(.09,.15,r.y)*(1.-smoothstep(.21,.32,r.y));
    vec3 skySpec=vec3(.45,.65,.8)*skyBand*(.55+cloud)
      +vec3(1.,.81,.53)*stripe*.68;
    if(category==13) skySpec+=vec3(.14,.1,.042)+.25*skySpec;
    color+=skySpec*(f+.061)*mix(.98,.24,indoorSurface);
  }
  if(gi && indoorSurface>0. && world.z< -16.){
    // Soft indirect light falling off from the two rear windows and doorway.
    vec2 offset=vec2(min(abs(abs(world.x)-7.5),abs(world.x)),world.y-3.97);
    vec3 window=vec3(world.x< -4.?-7.5:world.x>4.?7.5:0.,3.97,-24.)-world;
    float facing=clamp(dot(s.normal,normalize(window)),0.,1.);
    color+=s.albedo*vec3(.78,.78,.61)*(.12+.88*facing)/
      (1.+dot(offset,offset)*.35+window.z*window.z*.33);
  }
  // Analytic window highlights on worn steel. Broaden the frame edges
  // with roughness and suppress the highlight on oxidized patches.
  if(category==4 && indoorSurface>.5){
    vec3 ray=reflect(-V,s.normal);
    vec2 hit=world.yz+ray.yz*(11.-world.x*sign(ray.x))/max(.01,abs(ray.x));
    float edge=abs(mod(hit.y, .55)-.275);
    float glass=smoothstep(3.8,4.4,hit.x)*(1.-smoothstep(7.5,9.,hit.x))
                *(1.-smoothstep(1.42,1.91,abs(mod(hit.y,4.)-2.)));
    float F=.13+.87*pow(1.-clamp(dot(V,s.normal),0.,1.),5.);
    color+=vec3(1.25,1.046,.82)*glass*(1.-smoothstep(.2,.29,edge)*.64)
          * F*(1.-smoothstep(.28,.74,s.roughness));
  }
  // Skip fog in the virtual view. The main pass applies fog up to the water.
  if(mirrorPass){
    result = vec4(color,1.);
    return;
  }
  if(film>0. && hasMirror){
    vec2 uv = gl_FragCoord.xy/resolution;
    uv.y = 1.-uv.y;
    uv += .003*(grain(world.xz*9.).rg-.5);
    float F = .02+.98*pow(1.-clamp(dot(V,s.normal),0.,1.),5.);
    color = mix(color,texture(reflected,uv).rgb,film*F);
  }
  float d=length(cameraPosition-world);
  if(torch){
    float aim=dot(-V,torchDirection);
    float cone=smoothstep(.83,.98,aim)+1.65*smoothstep(.952,.995,aim);
    color+=s.albedo*vec3(1.19,1.08,.83)*cone*max(.05,dot(s.normal,V))/(.21+d*d*.084);
  }
  vec3 haze=mix(vec3(.57,.636,.675),vec3(.022,.033,.046),indoorSurface);
  float fog=mix(.000079*d,.012,indoorSurface);
  color=mix(haze,color,exp(-fog*d));
  result=vec4(color,1.);
}
