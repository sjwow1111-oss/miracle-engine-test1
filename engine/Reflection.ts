import * as T from "three";

// Mirror across y=0. Flipping the local Y basis restores handedness, so
// rasterization still uses front faces. Flip screen Y back at sampling time.
export class Reflection {
  readonly camera = new T.Camera();
  readonly target: T.WebGLRenderTarget;
  private readonly flip = new T.Matrix4().makeScale(1, -1, 1);

  constructor(type: T.TextureDataType) {
    this.camera.matrixAutoUpdate = false;
    this.target = new T.WebGLRenderTarget(1, 1, { type });
  }

  update(view: T.Camera) {
    view.updateMatrixWorld();
    const camera = this.camera;
    camera.matrix
      .copy(this.flip)
      .multiply(view.matrixWorld)
      .multiply(this.flip);
    camera.projectionMatrix.copy(view.projectionMatrix);
    camera.projectionMatrixInverse.copy(view.projectionMatrixInverse);
    camera.updateMatrixWorld(true);
  }

  resize(width: number, height: number) {
    this.target.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
  }
}
