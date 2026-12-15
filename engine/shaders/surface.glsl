flat in int category;
in vec3 local, halfSize;
uniform sampler2D noiseMap;
uniform bool weathering;

struct Surface {
  vec3 albedo;
  vec3 normal;
  float roughness;
};

vec4 grain(vec2 p) {
  return texture(noiseMap,p/256.);
}

Surface surfaceAt(vec3 p, vec3 face, vec4 base) {
  Surface s = Surface(base.rgb,face,base.a);
  if(!weathering || category==0) return s;

  vec3 u = abs(face.x)>.5 ? vec3(0,0,1) : vec3(1,0,0);
  vec3 v = abs(face.y)>.5 ? vec3(0,0,1) : vec3(0,1,0);
  vec2 uv = vec2(dot(p,u),dot(p,v));
  vec4 pores = grain(uv*74.);
  float patchiness = .48*grain(uv*.71).r + .29*grain(uv*2.6).g
                   + .15*grain(uv*10.).r + .08*pores.b;
  float streak = grain(uv*vec2(13.,.65)).r;
  float stain = smoothstep(.43,.73,patchiness+.13*(streak-.5));
  vec2 slope = pores.rg-.5;
  if(category==1){
    // Concrete: mineral streaks, mottled plaster and open pores.
    s.albedo *= mix(vec3(.98,.94,.89),vec3(.19,.19,.14),stain)
              * (.62+.58*pores.a);
    s.roughness = .78+.21*pores.r;
    slope *= .34;
  } else {
    // Distance to the nearest edge of the actual tile, in metres.
    vec2 q = vec2(dot(local,u),dot(local,v));
    vec2 edge = vec2(dot(halfSize,u),dot(halfSize,v))-abs(q);
    vec2 bevel = 1.-smoothstep(vec2(0.),vec2(.012),edge);
    float rim = max(bevel.x,bevel.y);
    float waterline = category==3 ? .38*exp(-abs(p.y-.58)*6.) : 0.;
    float dirt = clamp(.74*stain+.36*rim+waterline,0.,1.);
    s.albedo *= mix(vec3(.91,.96,.98),vec3(.15,.135,.072),dirt)
              * (.87+.18*pores.a);
    s.roughness = mix(base.a,.9,dirt);
    slope = slope*.058 + sign(q)*bevel*.32;
  }
  s.normal = normalize(face+slope.x*u+slope.y*v);
  return s;
}

float wetness(vec2 p){
  float water = .51*grain(p*.39).b+.28*grain(p*1.15).a
               +.15*grain(p*3.8).r+.06*grain(p*18.).g;
  return smoothstep(.43,.54,water);
}
