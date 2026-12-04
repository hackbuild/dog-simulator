/**
 * A memory stream of events scored by recency, importance and relevance.
 */
import * as w from "./wasm/drives.js";
/** One memory, newest first in `items()`, with whatever the host stored beside it. */
export interface MemoryItem<T> {
    text: string;
    importance: number;
    /** game hours since the start */
    hour: number;
    data: T;
}
/** Memories ranked by recency, importance and relevance (Park et al. 2023). */
export declare class MemoryStream<T = undefined> {
    readonly inner: w.MemoryStream;
    readonly capacity: number;
    private data;
    constructor(o?: {
        capacity?: number;
        decay?: number;
    });
    /** Adds a memory at the front; the oldest past `capacity` is dropped. `data` rides along (a time, an event id). */
    add(text: string, importance: number, hour: number, data?: T): void;
    /** Texts of the best `k`, highest score first; ties keep the newer. */
    retrieve(hour: number, cues: string[], k: number): string[];
    /** Every memory, newest first. */
    items(): MemoryItem<T>[];
    /** The best `k` (default all) with their scores and places in `items()`, highest score first; ties keep the newer. */
    rank(hour: number, cues: string[], k?: number): {
        index: number;
        score: number;
        item: MemoryItem<T>;
    }[];
    /** Forgets the memory at `index` in `items()`; false when there is none. */
    remove(index: number): boolean;
    /** Forgets every memory; the importance sum stays. */
    clear(): void;
    /** Importance summed since the last reflection; set it to 0 when the host reflects on its own schedule. */
    get pendingImportance(): number;
    set pendingImportance(v: number);
    /** True once summed importance reaches the budget; resets the sum. */
    shouldReflect(budget: number): boolean;
    get length(): number;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
