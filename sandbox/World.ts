import * as T from "three";
import { Geometry } from "./Geometry";
import { hall } from "./Hall";
import { poolProps } from "./PoolProps";
import { annex } from "./Annex";
import { farm } from "./Farm";
import { grove, leafMap } from "./Grove";
import { lettering } from "./Paint";
import { Crops } from "./Crops";
import { Birds } from "./Birds";

export function world() {
  const architecture = new Geometry();
  hall(architecture);
  return {
    hall: architecture.finish(),
    pool: poolProps(),
    rooms: annex(),
    farm: farm(),
    grove: grove(),
    paint: lettering(),
    leaves: leafMap(),
    actors: (vp: T.Matrix4, map: T.Texture) => {
      const group = new T.Group(),
        crops = new Crops(vp, map),
        birds = new Birds();
      group.add(crops.group, birds.group);
      return {
        group,
        update(camera: T.Camera, t: number) {
          crops.update(camera, t);
          birds.update(t);
        },
        dispose() {
          crops.dispose();
          birds.dispose();
        },
      };
    },
  };
}
