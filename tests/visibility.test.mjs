import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { instance } = await WebAssembly.instantiate(
  await readFile("engine/native/visibility.wasm"),
);
const api = instance.exports;
const view = (ptr, size) => new Float32Array(api.memory.buffer, ptr, size);
test("rejects out of bounds lengths", () => {
  assert.equal(api.cull(0), 0);
  assert.equal(api.cull(-1), -1);
  assert.equal(api.cull(api.capacity() + 1), -1);
});
test("keeps touching boxes, rejects all six outside cases and compacts in order", () => {
  const planes = view(api.frustum(), 24);
  const data = view(api.input(), 88);
  for (let i = 0; i < 6; i++) {
    const axis = i >> 1,
      sign = i % 2 ? -1 : 1;
    planes[i * 4 + axis] = sign;
    planes[i * 4 + 3] = 1;
    data[i * 11 + axis] = -sign * 2;
  }
  data.set([2, 0, 0, 2, 1, 1, 0, 0, 0, 0.25, 2], 66);
  data.set([0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 3], 77);
  assert.equal(api.cull(8), 2);
  assert.deepEqual(view(api.output(), 22), data.slice(66));
});
