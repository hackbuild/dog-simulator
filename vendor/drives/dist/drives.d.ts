/**
 * Homeostatic drives that rise and fall with time, events and the body
 * clock.
 */
import * as w from "./wasm/drives.js";
/** Sleepiness from the body clock at an hour 0 to 24 (peaks of activity near 7 and 19). */
export declare function bodyClock(hour: number): number;
/** Drive reduction reward over named deficits (Keramati and Gutkin 2011). */
export declare class Drives<K extends string> {
    readonly inner: w.Drives;
    readonly keys: K[];
    constructor(weights: Record<K, number>, opts?: {
        n?: number;
        m?: number;
        gain?: number;
    });
    private vec;
    get values(): Record<K, number>;
    set(values: Partial<Record<K, number>>): void;
    /** The drive of a state, or of the current one. */
    distance(state?: Partial<Record<K, number>>): number;
    /** Reward of an act with this expected effect; reductions scaled by `scale`. */
    rewardOf(effect: Partial<Record<K, number>>, scale?: number): number;
    grow(dt: number, rates: Partial<Record<K, number>>): void;
    setShape(n: number, m: number, gain: number): void;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
