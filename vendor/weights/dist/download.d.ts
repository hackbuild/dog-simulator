/**
 * One resumable download into a backend. A download is written as parts of
 * `partBytes` with a meta record updated after each part. An interrupted
 * download keeps what it has; the next asks the server for the rest with a
 * Range request guarded by If-Range, and starts over when the server
 * answers 200 instead of 206 or when the 206 carries a different ETag or
 * Last-Modified than the stored parts. The SHA-256 is computed as the
 * bytes stream in, and checked when the reference carries one.
 */
import type { Backend, Meta } from "./backends.js";
import { type Estimate, type GetOptions, type WeightRef } from "./types.js";
/** What a download needs from its store. */
export interface Downloader {
    backend: Backend;
    partBytes: number;
    fetch: typeof fetch;
    now: () => number;
    estimate: () => Promise<Estimate>;
}
export declare function assemble(b: Backend, meta: Meta): Promise<Blob | null>;
export declare function download(d: Downloader, ref: WeightRef, key: string, o: GetOptions): Promise<Blob>;
