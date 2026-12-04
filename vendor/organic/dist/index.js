// @hackbuild/organic: springs, inertialization, seeded noise and samplers.
// Scalar functions are plain TypeScript (./scalar.ts); batch springs, pose
// inertialization and seeded noise banks run in wasm after load().
import { assertReady, loadWasm, loadWasmSync } from "./load.js";
import * as wasm from "./wasm/organic.js";
export * from "./scalar.js";
export { SpringBank, Inertializer, NoiseBank, SeededRng, CascadeBank } from "./wasm/organic.js";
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
    assertReady("@hackbuild/organic");
    return wasm.goldenTrace(seed);
}
