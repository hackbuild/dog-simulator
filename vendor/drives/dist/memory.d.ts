/**
 * A memory stream of events scored by recency, importance and relevance.
 */
import * as w from "./wasm/drives.js";
/** Memories ranked by recency, importance and relevance (Park et al. 2023). */
export declare class MemoryStream {
    readonly inner: w.MemoryStream;
    constructor(o?: {
        capacity?: number;
        decay?: number;
    });
    add(text: string, importance: number, hour: number): void;
    retrieve(hour: number, cues: string[], k: number): string[];
    get pendingImportance(): number;
    /** True once summed importance reaches the budget; resets the sum. */
    shouldReflect(budget: number): boolean;
    get length(): number;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
