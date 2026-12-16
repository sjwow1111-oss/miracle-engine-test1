// Linear radiance. N, V and L are normalized and point away from the surface.
// Multiply by incident radiance and visibility outside. Includes N dot L.
vec3 miracleDirect(vec3 N,vec3 V,vec3 L,vec3 base,float metal,float rough,float ior){
  float nl=dot(N,L), nv=dot(N,V);
  if(nl<=0.0 || nv<=0.0) return vec3(0.0);
  vec3 H=normalize(V+L);
  float nh=clamp(dot(N,H),0.0,1.0);
  float a2=pow(clamp(rough,0.06,1.0),4.0);
  float d=nh*nh*(a2-1.0)+1.0;
  float D=a2/(3.14159265*d*d);
  float vis=0.5/max(1e-6,nl*sqrt(nv*nv*(1.0-a2)+a2)+nv*sqrt(nl*nl*(1.0-a2)+a2));
  float f=(ior-1.0)/(ior+1.0);
  vec3 F0=mix(vec3(f*f),base,metal);
  vec3 F=F0+(1.0-F0)*pow(1.0-clamp(dot(V,H),0.0,1.0),5.0);
  return nl*((1.0-F)*(1.0-metal)*base/3.14159265+D*vis*F);
}
// source is incident in-scattered light times phase and scattering albedo.
// Initialize sum to zero and transmittance to one before marching.
void miracleFogStep(inout vec3 sum,inout float transmittance,vec3 source,float extinction,float ds){
  float t=exp(-max(extinction,0.0)*max(ds,0.0));
  sum+=transmittance*(1.0-t)*source;
  transmittance*=t;
}
