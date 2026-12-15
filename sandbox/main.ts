import { Renderer } from "../engine/Renderer";
import { Batch } from "../engine/Batch";
import { world } from "./World";
import { pool } from "./pool";
import { Ambience } from "./Ambience";
import { Walker } from "./Explore";
import { places } from "./Layout";

const $ = <E extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as E;
async function start() {
  const canvas = document.querySelector("canvas")!;
  const batch = await Batch.create(pool());
  const engine = new Renderer(canvas, batch, world());
  const menu = $<HTMLDialogElement>("menu");
  const stats = document.querySelector("small")!;
  const walker = new Walker(canvas, togglePause, torch);
  const camera = walker.camera;
  const sound = new Ambience();
  sound.pause(false);
  walker.onStep = sound.step;
  const audio = $<HTMLInputElement>("sound");
  audio.disabled = !window.AudioContext;
  audio.checked = false;
  audio.onchange = () => sound.setEnabled(audio.checked);
  const query = new URLSearchParams(location.search);
  const still = query.has("capture");
  const locationIndex = Number(query.get("view"));
  walker.go(places[locationIndex] ? locationIndex : 0);
  let dirty = true,
    time = 0,
    last = 0,
    scale = 1,
    slow = 0,
    fast = 0;
  const quality = $<HTMLSelectElement>("quality");
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    engine.resize(w, h, scale);
    dirty = true;
  }
  function torch() {
    engine.torch.value = !engine.torch.value;
    $("lamp").setAttribute("aria-pressed", String(engine.torch.value));
    dirty = true;
  }
  function togglePause() {
    walker.stop();
    walker.paused = !walker.paused;
    sound.pause(walker.paused);
    if (walker.paused) menu.showModal();
    else menu.close();
    dirty = !walker.paused;
    last = 0;
  }
  $("lamp").onclick = torch;
  $("pause").onclick = $("resume").onclick = $("close").onclick = togglePause;
  menu.oncancel = (e) => {
    e.preventDefault();
    if (walker.paused) togglePause();
  };
  places.forEach((v, i) => {
    const button = document.createElement("button");
    button.textContent = v.name;
    button.onclick = () => {
      walker.go(i);
      togglePause();
    };
    $("places").append(button);
  });
  for (const id of ["weathering", "wet", "gi"] as const) {
    const input = $<HTMLInputElement>(id);
    input.checked = true;
    input.onchange = () => {
      engine[id].value = input.checked;
      dirty = true;
    };
  }
  const mode = $<HTMLSelectElement>("mode");
  mode.onchange = () => {
    engine.debug.value = mode.selectedIndex;
    dirty = true;
  };
  quality.onchange = () => {
    scale = quality.value === "auto" ? 1 : Number(quality.value);
    slow = fast = 0;
    resize();
  };
  window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextrestored", () => {
    dirty = true;
  });
  document.addEventListener("visibilitychange", () => {
    walker.stop();
    sound.pause(document.hidden || walker.paused);
    last = 0;
    dirty = true;
  });
  resize();
  let started = false;
  engine.gpu.setAnimationLoop((now) => {
    if (
      document.hidden ||
      walker.paused ||
      engine.gpu.getContext().isContextLost()
    )
      return;
    const ms = last ? now - last : 16;
    last = now;
    const dt = Math.min(0.1, ms * 0.001);
    const moving = walker.update(dt);
    const { x, z } = camera.position;
    sound.update(x, z);
    const animated = !still && (z < -15.6 || Math.abs(x) > 11 || z > 16);
    if (!dirty && !moving && !animated) return;
    if (!still) {
      time += dt;
      if (quality.value === "auto" && !dirty) {
        slow = ms > 29 ? slow + 1 : 0;
        fast = ms < 19 ? fast + 1 : 0;
        if (slow > 11 && scale > 0.57) {
          scale = Math.max(0.56, scale - 0.13);
          slow = 0;
          resize();
        }
        if (fast > 120 && scale < 1) {
          scale = Math.min(1, scale + 0.065);
          fast = 0;
          resize();
        }
      }
    }
    dirty = false;
    const visible = engine.draw(camera, time);
    stats.textContent = [
      engine.hdr ? "HDR" : "LDR",
      visible + "/" + batch.count + " boxes",
      engine.gpu.info.render.calls + " draws",
      canvas.width + "×" + canvas.height,
    ].join(" · ");
    if (!started) {
      started = true;
      $("loader").hidden = true;
      if (still) $("hint").hidden = true;
      else window.setTimeout(() => $("hint").classList.add("gone"), 6200);
    }
  });
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    engine.gpu.setAnimationLoop(null);
    walker.dispose();
    sound.dispose();
    engine.dispose();
  });
}
start().catch((e) => {
  $("loader").textContent = "장면 초기화 실패 · " + e.message;
  console.error(e);
});
