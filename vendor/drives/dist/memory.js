/**
 * A memory stream of events scored by recency, importance and relevance.
 */
import { assertReady } from "./load.js";
import * as w from "./wasm/drives.js";
import { PKG } from "./common.js";
/** Memories ranked by recency, importance and relevance (Park et al. 2023). */
export class MemoryStream {
    inner;
    capacity;
    // the host's data per memory, kept in the same order as the wasm list
    data = [];
    constructor(o = {}) {
        assertReady(PKG);
        this.capacity = o.capacity ?? 60;
        if (!Number.isInteger(this.capacity) || this.capacity < 0)
            throw new Error(`${PKG}: memory capacity ${String(this.capacity)} is not a whole number of memories`);
        this.inner = new w.MemoryStream(this.capacity, o.decay ?? Number.NaN);
    }
    /** Adds a memory at the front; the oldest past `capacity` is dropped. `data` rides along (a time, an event id). */
    add(text, importance, hour, data) {
        this.inner.add(text, importance, hour);
        this.data.unshift(data);
        if (this.data.length > this.capacity)
            this.data.length = this.capacity;
    }
    /** Texts of the best `k`, highest score first; ties keep the newer. */
    retrieve(hour, cues, k) {
        const t = this.inner.texts();
        return Array.from(this.inner.retrieve(hour, cues, k), (i) => t[i]);
    }
    /** Every memory, newest first. */
    items() {
        const t = this.inner.texts();
        const m = this.inner.meta();
        return t.map((text, i) => ({ text, importance: m[2 * i], hour: m[2 * i + 1], data: this.data[i] }));
    }
    /** The best `k` (default all) with their scores and places in `items()`, highest score first; ties keep the newer. */
    rank(hour, cues, k = this.capacity) {
        const all = this.items();
        const s = this.inner.scores(hour, cues);
        return Array.from(this.inner.retrieve(hour, cues, k), (i) => ({ index: i, score: s[i], item: all[i] }));
    }
    /** Forgets the memory at `index` in `items()`; false when there is none. */
    remove(index) {
        if (!Number.isInteger(index) || index < 0)
            return false;
        const ok = this.inner.remove(index);
        if (ok)
            this.data.splice(index, 1);
        return ok;
    }
    /** Forgets every memory; the importance sum stays. */
    clear() {
        this.inner.clear();
        this.data.length = 0;
    }
    /** Importance summed since the last reflection; set it to 0 when the host reflects on its own schedule. */
    get pendingImportance() {
        return this.inner.pendingImportance;
    }
    set pendingImportance(v) {
        this.inner.pendingImportance = v;
    }
    /** True once summed importance reaches the budget; resets the sum. */
    shouldReflect(budget) {
        return this.inner.shouldReflect(budget);
    }
    get length() {
        return this.inner.length;
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
