/**
 * Sight: a camera's look rays, saliency with fixations (where the eyes go
 * next), and looming (something growing fast in view).
 */
import { type Rng } from "./scalar.js";
import * as w from "./wasm/senses.js";
import { type Vec3 } from "./common.js";
/**
 * A camera as 16 numbers: position, right, up, back (the columns of
 * three's matrixWorld), vertical fov in degrees, aspect, near, far.
 * `cameraFromThree` in `/three` builds one from a PerspectiveCamera.
 */
export type CameraArray = Float64Array;
/** A camera at a point looking along yaw (0 is +Z) and pitch (up positive), both radians; `fov` is the vertical field of view in degrees, as three's camera holds it. */
export declare function cameraLook(pos: Vec3, yaw: number, pitch: number, fov: number, aspect: number, near?: number, far?: number): CameraArray;
/** Options of {@link Saliency}; only `rng` is required. */
export interface SaliencyOptions {
    rng: Rng;
    /** feature grid the frame is sampled to (default 80 by 40) */
    width?: number;
    height?: number;
    gain?: number;
    /** the winner must beat this to become a fixation (default 0.35) */
    threshold?: number;
    /** fixation dwell median in seconds (default 0.83, Barber 2016) */
    fixationMedian?: number;
    /** inhibition of return in seconds (default 0.7) */
    iorSeconds?: number;
    /** an object within this angle of the winner ray takes the fixation (default 0.25 rad) */
    snapAngle?: number;
    groundY?: number;
    /** channel weights (default 1, 0.7, 0.6, 1.7) */
    channels?: {
        intensity?: number;
        blueYellow?: number;
        edges?: number;
        motion?: number;
    };
}
/** Where the eye goes next: the winning map cell, its world point and the object it snapped to. */
export interface Fixation {
    /** cell in the saliency map */
    x: number;
    y: number;
    value: number;
    point: Vec3;
    /** index into the objects passed to shift, or -1 for the ground */
    object: number;
}
/** Itti Koch saliency with top down bias and world space inhibition of return. */
export declare class Saliency {
    readonly inner: w.Saliency;
    constructor(o: SaliencyOptions);
    get mapWidth(): number;
    get mapHeight(): number;
    /** RGBA frame, row 0 at the top. Returns the map (mapWidth by mapHeight). */
    update(frame: Uint8Array | Uint8ClampedArray, width: number, height: number, now: number, camera: CameraArray): Float32Array;
    map(): Float32Array;
    /** Sets the gain on the summed channels, as a host that tunes it live does. */
    setGain(gain: number): void;
    /** Top down bias for the next update: `weight * exp(-d^2 / 6)` around the point's projection. */
    biasPoint(p: Vec3, weight: number): void;
    biasUv(u: number, v: number, weight: number): void;
    inhibit(dir: Vec3, until: number): void;
    get inhibited(): number;
    ready(now: number): boolean;
    winner(): {
        index: number;
        value: number;
    } | null;
    shift(now: number, camera: CameraArray, objects: Vec3[], arousal: number): Fixation | null;
    free(): void;
}
/** Options of {@link Looming}; every field has a default. */
export interface LoomOptions {
    /** startle under this tau in seconds (default 0.6) */
    tau?: number;
    minAngle?: number;
    maxGap?: number;
    refractory?: number;
}
/** Looming detector keyed by small integer ids; `observe` returns the tau of a startle or null. */
export declare class Looming {
    readonly inner: w.Loom;
    constructor(o?: LoomOptions);
    observe(id: number, size: number, dist: number, now: number): number | null;
    forget(id: number): void;
    /** Sets the startle threshold in seconds, as a host that scales it by temperament does each frame. */
    setTau(tau: number): void;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
