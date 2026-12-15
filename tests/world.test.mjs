import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { createServer } from "vite";

// Load the same modules the client uses. Construct the props first, since
// each large piece contributes its own footprint to the shared floor plan.
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
});
const load = (name) => server.ssrLoadModule("/sandbox/" + name + ".ts");
const { places, walkable, floor, fields } = await load("Layout");
const { Crops } = await load("Crops");
const geometries = [];
for (const [moduleName, factory] of [
  ["PoolProps", "poolProps"],
  ["Annex", "annex"],
  ["Farm", "farm"],
  ["Grove", "grove"],
]) {
  geometries.push((await load(moduleName))[factory]());
}
await server.close();

test("all generated meshes have complete attributes, finite coordinates and valid indices", () => {
  for (const g of geometries) {
    const count = g.attributes.position.count;
    for (const attr of Object.values(g.attributes)) {
      assert.equal(attr.count, count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    assert.ok(g.index.array.every((i) => i < count));
    assert.ok(g.boundingSphere.radius > 0 && g.boundingSphere.radius < 180);
  }
});

test("every arrival has clearance; solid walls, furniture and the field boundaries block walking", () => {
  for (const { x, z, name } of places) assert.ok(walkable(x, z), name);
  for (const [x, z] of [
    [7, 0],
    [0, 16],
    [0, -16],
    [11, -20],
    [4, -17],
    [-4, -23],
    [6.59, -22.46],
    [-6.59, -22.46],
    [4.85, -52],
    [-3.2, -34.2],
    [32, -20],
    [0, -59],
  ]) {
    assert.equal(walkable(x, z), false, x + " " + z);
  }
});

function route(points) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [nx, nz] = points[i];
    const count = Math.ceil(Math.hypot(nx - x, nz - z) / 0.05);
    let last = floor(x, z);
    for (let j = 0; j <= count; j++) {
      const px = x + ((nx - x) * j) / count,
        pz = z + ((nz - z) * j) / count;
      assert.ok(walkable(px, pz), "blocked at " + px + ", " + pz);
      const y = floor(px, pz);
      assert.ok(Math.abs(y - last) < 0.04);
      last = y;
    }
  }
}
test("a continuous return walk connects the basin, both rooms, lobby and red roof", () => {
  route([
    [0, 0],
    [0, 14.97],
    [3.54, 14.97],
    [8.11, 14.97],
    [8.11, 7.46],
    [7.7, 6.86],
    [7.7, 4.28],
    [8.11, 3.5],
    [8.11, -17.29],
    [8.11, -20],
    [-8.15, -20],
    [-8.15, -16],
    [-8.15, -20],
    [0, -20],
    [0, -46.1],
    [4.85, -46.1],
    [4.85, -47.1],
  ]);
  // Return along the opposite deck around the lifeguard station.
  route([
    [-8.15, -16],
    [-8.15, 3.28],
    [-9.7, 4.71],
    [-9.7, 6.03],
    [-8.065, 7.34],
    [-8.065, 14.97],
    [0, 14.97],
  ]);
  assert.equal(floor(0, 10), 0);
  assert.equal(floor(0, 14), 2);
});
test("every rice root has a 3D plant; frustum changes on rotation without moving", () => {
  assert.equal(fields.length, 8);
  const plants = new Crops(new T.Matrix4(), new T.Texture());
  assert.equal(plants.count, 8064);
  const cam = new T.PerspectiveCamera(72, 1.66, 0.055, 235);
  const visible = () =>
    plants.group.children.slice(0, 3).map((m) => m.geometry.instanceCount);
  cam.position.set(0, 3.61, -27);
  cam.updateMatrixWorld();
  plants.update(cam, 0);
  const forward = visible();
  assert.ok(forward.every((n) => n > 0));
  const sum = forward.reduce((a, b) => a + b, 0);
  assert.ok(sum > 500 && sum < plants.count);
  cam.rotation.y = Math.PI;
  cam.updateMatrixWorld();
  plants.update(cam, 1);
  assert.ok(visible().reduce((a, b) => a + b, 0) < sum * 0.1);
  plants.dispose();
});
