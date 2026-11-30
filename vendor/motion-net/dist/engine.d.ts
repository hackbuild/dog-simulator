/**
 * The engine that evaluates the network. `engineMain` drives the crate's
 * plain C ABI (`mn_*`) over linear memory and talks to its owner through a
 * port. The same function runs in a blob worker or in the page (see
 * predictor.ts). The worker source is `engineMain` turned back into text,
 * so the function reads nothing from this module's scope.
 *
 * Protocol, page to engine: "configure-network" (wasm bytes, dims, blob,
 * tensor table), "infer" (requestId, input), "teardown".
 * Engine to page: "network-configured", "network-configure-failed",
 * "inference-done" (requestId, outputs, inferenceMs), "inference-failed"
 * (requestId, message), "network-crashed" (message).
 */
import type { Dims, Dtype } from "./weights.js";
/** Where the network runs: a blob worker or the page. */
export type EngineMode = "worker" | "page";
/** One evaluation of the network: 16 frames of output, the code and the time it took. */
export interface RawPrediction {
    /** 16 rows of 412 denormalized values. */
    frames: Float32Array;
    /** Refined code, 1024 values. */
    code: Float32Array;
    /** Code estimate before refinement. */
    code0: Float32Array;
    /** Milliseconds the evaluation took where it ran (measured). */
    ms: number;
}
interface TensorSlot {
    key: string;
    dtype: Dtype;
    offset: number;
    count: number;
}
export type EngineIn = {
    kind: "configure-network";
    wasm: ArrayBuffer;
    dims: Dims;
    blob: ArrayBuffer;
    tensors: TensorSlot[];
} | {
    kind: "infer";
    requestId: number;
    input: Float32Array;
} | {
    kind: "teardown";
};
export type EngineOut = {
    kind: "network-configured";
    inputLength: number;
} | {
    kind: "network-configure-failed";
    message: string;
} | {
    kind: "inference-done";
    requestId: number;
    frames: Float32Array;
    code: Float32Array;
    code0: Float32Array;
    inferenceMs: number;
} | {
    kind: "inference-failed";
    requestId: number;
    message: string;
} | {
    kind: "network-crashed";
    message: string;
};
export interface Port {
    onmessage: ((ev: {
        data: EngineIn;
    }) => void) | null;
    postMessage(msg: EngineOut, transfer?: Transferable[]): void;
}
/**
 * The engine loop. Self contained: the worker source is this function's
 * text, so it must not touch anything outside its own body.
 */
export declare function engineMain(port: Port): void;
export {};
