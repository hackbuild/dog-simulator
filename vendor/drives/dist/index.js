/**
 * @hackbuild/drives: homeostatic drives, sampled behaviour choice with a
 * why, cue learning, sleep and a memory stream. The cores run in wasm
 * after load(); task gating and inference scheduling are plain TypeScript
 * (./task.ts, ./schedule.ts). Every class that draws random numbers takes
 * an injected Rng and seeds its wasm stream from it. Each part has a file.
 */
import { assertReady, loadWasm, loadWasmSync } from "./load.js";
import * as w from "./wasm/drives.js";
import { PKG } from "./common.js";
export { seededRng, seedFrom } from "./common.js";
export { bodyClock, Drives } from "./drives.js";
export { Chooser, GoalBoost } from "./choice.js";
export { CueLearner } from "./learning.js";
export { Sleep } from "./sleep.js";
export { MemoryStream } from "./memory.js";
export * from "./clock.js";
export * from "./schedule.js";
export * from "./task.js";
/** Loads the wasm core once; call and await it before any class. Pass a URL, a Response, bytes or a compiled module, or nothing to decode the inlined copy. */
export async function load(source) {
    await loadWasm(source);
}
/** Loads the wasm core synchronously from bytes or a compiled module. */
export function loadSync(source) {
    loadWasmSync(source);
}
/** A fixed trace of 175 core values for one seed, used to check that two builds of the core agree bit for bit. */
export function goldenTrace(seed) {
    assertReady(PKG);
    return w.goldenTrace(seed);
}
