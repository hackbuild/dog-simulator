/**
 * @hackbuild/senses: perception for simulated animals. The heavy parts run
 * in wasm after load(); scalar helpers are plain TypeScript (./scalar.ts).
 * Every class that draws random numbers takes an injected Rng and seeds its
 * wasm stream from it, so a seeded run replays. Sight, smell, tracking and
 * the grid each have a file.
 */
import { assertReady, loadWasm, loadWasmSync } from "./load.js";
import * as w from "./wasm/senses.js";
import { PKG } from "./common.js";
export {} from "./common.js";
export { cameraLook, Saliency, Looming } from "./sight.js";
export { OdourField, Sniffer } from "./smell.js";
export { Tracker, PerceptMemory } from "./tracking.js";
export { UNKNOWN, FREE, OCCUPIED, OccupancyGrid } from "./grid.js";
export * from "./scalar.js";
/** Loads the wasm. With no argument the inlined copy is used (works from file://). */
export async function load(source) {
    await loadWasm(source);
}
/** Loads the wasm synchronously from bytes or a compiled module. */
export function loadSync(source) {
    loadWasmSync(source);
}
/** The golden scenario run in wasm, for the native and wasm agreement test. */
export function goldenTrace(seed) {
    assertReady(PKG);
    return w.goldenTrace(seed);
}
