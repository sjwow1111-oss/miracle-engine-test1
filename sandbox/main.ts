import { poolProps } from "./PoolProps";
import { PerspectiveCamera } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Renderer } from "../engine/Renderer";
import { Batch } from "../engine/Batch";
import { pool } from "./pool";

const stats = document.querySelector("small")!;
async function start() {
  const canvas = document.querySelector("canvas")!;
  const batch = await Batch.create(pool());
  const engine = new Renderer(canvas, batch, poolProps());
  const camera = new PerspectiveCamera(64, 1, 0.08, 120);
  camera.position.set(2.83, 3.27, 12.41);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(-2.52, 2.76, -4.4);
  controls.maxDistance = 30;
  controls.minDistance = 0.5;
  controls.enableDamping = true;
  controls.update();
  controls.saveState();
  let dirty = true;
  function invalidate() {
    dirty = true;
  }
  controls.addEventListener("change", invalidate);
  function resize() {
    camera.aspect = canvas.clientWidth / Math.max(canvas.clientHeight, 1);
    camera.updateProjectionMatrix();
    engine.resize(canvas.clientWidth, canvas.clientHeight);
    invalidate();
  }
  resize();
  window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextrestored", invalidate);
  function toggle(id: string, flag: { value: boolean }) {
    const input = document.querySelector<HTMLInputElement>(id)!;
    input.checked = flag.value;
    input.addEventListener("change", () => {
      flag.value = input.checked;
      invalidate();
    });
  }
  toggle("#weathering", engine.weathering);
  toggle("#wet", engine.wet);
  toggle("#gi", engine.gi);
  const buttons = document.querySelectorAll("nav button");
  buttons.forEach((button, i) =>
    button.addEventListener("click", () => {
      buttons.forEach((b) =>
        b.setAttribute("aria-pressed", String(button === b)),
      );
      engine.debug.value = i;
      invalidate();
    }),
  );
  const menu = document.querySelector("select")!;
  const views = [
    [2.83, 3.27, 12.41, -2.52, 2.76, -4.4],
    [-1.56, 2.19, 4.65, -6.8, 1.45, 3.77],
    [-5.14, 2.75, 8.23, -8.3, 3.58, 5.16],
    [3.94, 1.42, -3.32, -0.73, 4.26, -14.2],
  ];
  function changeView() {
    const v = views[menu.selectedIndex];
    controls.enableDamping = false;
    controls.update();
    camera.position.fromArray(v);
    controls.target.fromArray(v, 3);
    controls.update();
    controls.enableDamping = true;
    invalidate();
  }
  menu.addEventListener("change", changeView);
  document.querySelector("#home")!.addEventListener("click", () => {
    menu.selectedIndex = 0;
    changeView();
  });
  engine.gpu.setAnimationLoop(() => {
    controls.update();
    if (!dirty || engine.gpu.getContext().isContextLost()) return;
    dirty = false;
    const visible = engine.draw(camera);
    stats.textContent = [
      engine.hdr ? "HDR" : "LDR",
      visible + "/" + batch.count + " boxes",
      engine.gpu.info.render.calls + " draws",
    ].join("  ·  ");
  });
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    engine.gpu.setAnimationLoop(null);
    controls.dispose();
    engine.dispose();
  });
}
start().catch((error) => {
  stats.textContent = "초기화 실패 · " + error.message;
  console.error(error);
});
