import * as T from "three";
import { floor, walkable, places } from "./Layout";

const clamp = T.MathUtils.clamp;
export class Walker {
  readonly camera = new T.PerspectiveCamera(72, 1, 0.055, 235);
  private keys = new Set<string>();
  private stick = new T.Vector2();
  private lookId = -1;
  private padId = -1;
  private prev = new T.Vector2();
  private origin = new T.Vector2();
  private velocity = new T.Vector2();
  private bob = 0;
  private distance = 0;
  private yaw = 0;
  private pitch = 0;
  private dirty = true;
  private controller = new AbortController();
  private pad = document.querySelector<HTMLElement>("#pad")!;
  private thumb = document.querySelector<HTMLElement>("#thumb")!;
  paused = false;
  onStep = (outside: boolean) => {};
  constructor(
    private canvas: HTMLCanvasElement,
    togglePause: () => void,
    torch: () => void,
  ) {
    this.go(0);
    const opt = { signal: this.controller.signal };
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.code === "Escape") {
          e.preventDefault();
          if (!e.repeat) togglePause();
          return;
        }
        if (this.paused) return;
        if (e.code === "KeyF" && !e.repeat) torch();
        if (e.code.startsWith("Arrow")) e.preventDefault();
        this.keys.add(e.code);
      },
      opt,
    );
    window.addEventListener("keyup", (e) => this.keys.delete(e.code), opt);
    window.addEventListener("blur", () => this.stop(), opt);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault(), opt);
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (this.paused) return;
        canvas.setPointerCapture(e.pointerId);
        if (
          e.pointerType !== "mouse" &&
          e.clientX < innerWidth * 0.44 &&
          this.padId < 0
        ) {
          this.padId = e.pointerId;
          this.origin.set(e.clientX, e.clientY);
          this.pad.style.left = e.clientX + "px";
          this.pad.style.top = e.clientY + "px";
          this.pad.classList.add("active");
        } else if (this.lookId < 0) {
          this.prev.set(e.clientX, e.clientY);
          this.lookId = e.pointerId;
        }
      },
      opt,
    );
    const end = (e: PointerEvent) => {
      if (e.pointerId === this.padId) this.releasePad();
      if (e.pointerId === this.lookId) this.lookId = -1;
    };
    for (const type of [
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const)
      canvas.addEventListener(type, end, opt);
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (this.paused) return;
        if (e.pointerId === this.padId) {
          this.stick
            .set(e.clientX, e.clientY)
            .sub(this.origin)
            .multiplyScalar(1 / 49)
            .clampLength(0, 1);
          this.thumb.style.transform =
            "translate(" +
            this.stick.x * 34 +
            "px," +
            this.stick.y * 34 +
            "px)";
        } else if (e.pointerId === this.lookId) {
          const k =
            e.pointerType === "mouse"
              ? 0.0033
              : 2.5 / Math.max(340, Math.min(innerWidth, innerHeight));
          this.yaw -= (e.clientX - this.prev.x) * k;
          this.pitch = clamp(
            this.pitch - (e.clientY - this.prev.y) * k,
            -1.42,
            1.42,
          );
          this.prev.set(e.clientX, e.clientY);
          this.dirty = true;
        }
      },
      opt,
    );
  }
  private releasePad() {
    this.padId = -1;
    this.stick.set(0, 0);
    this.pad.classList.remove("active");
    this.pad.style.left = this.pad.style.top = this.thumb.style.transform = "";
  }
  stop() {
    this.keys.clear();
    this.releasePad();
    this.lookId = -1;
    this.velocity.set(0, 0);
  }
  go(index: number) {
    this.stop();
    const { x, z, yaw, pitch } = places[index];
    this.camera.position.set(x, floor(x, z) + 1.61, z);
    this.pitch = pitch;
    this.yaw = yaw;
    this.distance = this.bob = 0;
    this.dirty = true;
    this.update(0);
  }
  update(dt: number) {
    const active = this.dirty;
    this.dirty = false;
    if (this.paused) return false;
    const held = (code: string) => Number(this.keys.has(code));
    const turn =
      held("ArrowLeft") - held("ArrowRight") + held("KeyQ") - held("KeyE");
    this.yaw += turn * dt * 1.75;
    const x = held("KeyD") - held("KeyA") + this.stick.x,
      z =
        held("KeyW") +
        held("ArrowUp") -
        held("KeyS") -
        held("ArrowDown") -
        this.stick.y;
    const speed =
      (held("ShiftLeft") || held("ShiftRight") ? 4.55 : 2.58) /
      Math.max(1, Math.hypot(x, z));
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    const p = this.camera.position;
    const v = this.velocity;
    v.x = T.MathUtils.damp(v.x, (x * c - z * s) * speed, 18, dt);
    v.y = T.MathUtils.damp(v.y, (-z * c - x * s) * speed, 18, dt);
    if (v.length() < 0.006) v.set(0, 0);
    const n = Math.ceil((dt * v.length()) / 0.074);
    const x0 = p.x,
      z0 = p.z;
    for (let i = 0; i < n; i++) {
      const nx = p.x + (dt * v.x) / n,
        nz = p.z + (dt * v.y) / n;
      if (walkable(nx, p.z)) p.x = nx;
      if (walkable(p.x, nz)) p.z = nz;
    }
    const moved = Math.hypot(p.x - x0, p.z - z0);
    const steps = this.distance;
    this.distance += moved;
    if (Math.floor(steps / 0.94) !== Math.floor(this.distance / 0.94))
      this.onStep(p.z < -24 || Math.abs(p.x) > 11 || p.z > 16);
    const lastY = p.y;
    this.bob = T.MathUtils.damp(this.bob, moved > 0.0004 ? 0.024 : 0, 11, dt);
    p.y = 1.61 + floor(p.x, p.z) + Math.sin(this.distance * 6.684) * this.bob;
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    return !!(active || turn || moved || Math.abs(lastY - p.y) > 0.0001);
  }
  dispose() {
    this.controller.abort();
  }
}
