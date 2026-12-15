import { spawnSync } from "node:child_process";

const zig = spawnSync("zig", ["version"]).status === 0;
const compiler = process.env.CXX || (zig ? "zig" : "clang++");
const flags = compiler === "zig" ? ["c++"] : [];
const result = spawnSync(
  compiler,
  [
    ...flags,
    "--target=wasm32-freestanding",
    "-O3",
    "-nostdlib",
    "-fno-exceptions",
    "-fno-rtti",
    "-ffreestanding",
    "-Wl,--no-entry",
    "-Wl,--export-memory",
    "engine/native/visibility.cpp",
    "-o",
    "engine/native/visibility.wasm",
  ],
  { stdio: "inherit" },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
