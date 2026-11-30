/**
 * One weight store over OPFS, Cache Storage, IndexedDB parts and memory:
 * the first backend that opens, one download per key across calls and
 * across pages (Web Locks), the rows a page lists, the licence line once
 * per model, the storage estimate and persistence. Each download itself is
 * resumable, in parts of `partBytes` (default 128 MB); see download.ts.
 */
import { type StoreOptions, type WeightStore } from "./types.js";
export { WeightError, type WeightRef, type Progress, type GetOptions, type StoreOptions, type Estimate, type WeightStore, type DownloadRow, type LocksLike } from "./types.js";
/**
 * Open a store. The first backend whose meta read works is used; a backend
 * that throws on open (OPFS on file://, a blocked IndexedDB) is skipped.
 */
export declare function openWeightStore(opts?: StoreOptions): Promise<WeightStore>;
/** The model a weight key belongs to: its Hugging Face repo, the folder of any other URL, or a non URL key as is. */
export declare function modelOf(key: string): string;
/** True the first time a model is named in this page session; shared by every hackbuild package through a global symbol. */
export declare function firstInSession(model: string): boolean;
