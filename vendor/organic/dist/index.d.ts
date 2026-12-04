import { type WasmSource } from "./load.js";
export * from "./scalar.js";
export type { WasmSource } from "./load.js";
export { SpringBank, Inertializer, NoiseBank, SeededRng, CascadeBank } from "./wasm/organic.js";
/** Loads the wasm. With no argument the inlined copy is used (works from file://). */
export declare function load(source?: WasmSource): Promise<void>;
/** Loads the wasm synchronously from bytes or a compiled module. */
export declare function loadSync(source: ArrayBuffer | ArrayBufferView | WebAssembly.Module): void;
/** The golden scenario run in wasm, for the native and wasm agreement test. */
export declare function goldenTrace(seed: number): Float64Array;
