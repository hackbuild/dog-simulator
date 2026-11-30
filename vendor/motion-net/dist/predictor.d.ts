/**
 * The page side of the network: starts the engine in a dedicated worker
 * built from a Blob URL, so it runs from file://, or in the page behind a
 * MessageChannel, where each message is a task of its own and the browser
 * can paint between two evaluations; then sends inputs and matches answers.
 */
import type { Weights } from "./weights.js";
import { type EngineMode, type EngineOut, type RawPrediction } from "./engine.js";
/** Options of `Predictor.create`: worker choice, wasm source and worker start timeout. */
export interface PredictorOptions {
    /** "auto" tries a worker and falls back to the page; true insists on a worker; false runs in the page. */
    worker?: boolean | "auto";
    /** The wasm: a URL or bytes. Defaults to the base64 copy shipped in the package. */
    wasm?: URL | string | ArrayBuffer | ArrayBufferView;
    /** How long a worker may take to report ready before the page fallback takes over, ms. */
    workerTimeoutMs?: number;
}
/** Evaluates the network, in a worker or in the page. */
export declare class Predictor {
    readonly mode: EngineMode;
    private readonly waiting;
    private nextId;
    private channel;
    private dead;
    /** Why the worker was not used, when it was not. */
    fallbackReason: string | null;
    /** Raw input length the network takes; set by `create`. */
    inputLength: number;
    private constructor();
    /** Runs one evaluation on a raw input of 339 values. */
    predict(input: Float32Array): Promise<RawPrediction>;
    dispose(): void;
    /** @internal Rejects every pending run and every later one. */
    fail(message: string): void;
    /** @internal */
    receive(m: EngineOut): void;
    private rejectAll;
    private shutdown;
    static create(weights: Weights, opts?: PredictorOptions): Promise<Predictor>;
}
