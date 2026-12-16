// CSS dimensions in pixels. Scale ranges from 0.5 to 1 after profiling.
const tiers = {
  LOW:[520000,512,0], MED:[920000,1024,8], HIGH:[1840000,2048,16],
  EXTRA:[2560000,2048,24], ULTRA:[3690000,3072,32], REAL:[8290000,4096,48]
};
export function quality(tier,w,h,dpr=1,scale=1,limit=4096) {
  if (!Object.hasOwn(tiers,tier) || ![w,h,dpr,scale,limit].every(x=>Number.isFinite(x)&&x>0))
    throw new RangeError("Invalid tier or dimensions");
  const [pixels,shadow,steps]=tiers[tier];
  const ratio=Math.min(dpr,Math.sqrt(pixels/(w*h)),limit/Math.max(w,h))*Math.min(1,Math.max(.5,scale));
  return {width:Math.max(1,Math.floor(w*ratio)),height:Math.max(1,Math.floor(h*ratio)),
    shadowSize:Math.min(limit,shadow),volumeSteps:steps};
}
