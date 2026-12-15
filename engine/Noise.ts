import * as T from "three";

// A periodic 256² value-noise texture. Hardware interpolation and mipmaps
// avoid hashing at every octave and soften details under minification.
export function surfaceNoise() {
  const bytes = new Uint8Array(256 * 256 * 4);
  let state = 714;
  for (let i = 0; i < bytes.length; i++) {
    state = (state * 16807) % 2147483647;
    bytes[i] = state >>> 23;
  }
  const map = new T.DataTexture(bytes, 256, 256);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
