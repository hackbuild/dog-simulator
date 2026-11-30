/**
 * Homeostatic drives that rise and fall with time, events and the body
 * clock.
 */
import { assertReady } from "./load.js";
import * as w from "./wasm/drives.js";
import { PKG } from "./common.js";
/** Sleepiness from the body clock at an hour 0 to 24 (peaks of activity near 7 and 19). */
export function bodyClock(hour) {
    assertReady(PKG);
    return w.bodyClock(hour);
}
/** Drive reduction reward over named deficits (Keramati and Gutkin 2011). */
export class Drives {
    inner;
    keys;
    constructor(weights, opts = {}) {
        assertReady(PKG);
        this.keys = Object.keys(weights);
        this.inner = new w.Drives(Float64Array.from(this.keys.map((k) => weights[k])), opts.n ?? 3, opts.m ?? 4, opts.gain ?? 2.4);
    }
    vec(p, base) {
        return Float64Array.from(this.keys.map((k, i) => p[k] ?? (base ? base[i] : 0)));
    }
    get values() {
        const v = this.inner.values();
        return Object.fromEntries(this.keys.map((k, i) => [k, v[i]]));
    }
    set(values) {
        this.inner.setValues(this.vec(values, this.inner.values()));
    }
    /** The drive of a state, or of the current one. */
    distance(state) {
        return this.inner.distance(state ? this.vec(state, this.inner.values()) : this.inner.values());
    }
    /** Reward of an act with this expected effect; reductions scaled by `scale`. */
    rewardOf(effect, scale = 1) {
        return this.inner.rewardOf(this.vec(effect), scale);
    }
    grow(dt, rates) {
        this.inner.grow(dt, this.vec(rates));
    }
    setShape(n, m, gain) {
        this.inner.setShape(n, m, gain);
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
