/**
 * Tracking: a tracker that keeps one target, and a memory of percepts that
 * fades what has not been seen for a while.
 */
import { type Rng } from "./scalar.js";
import * as w from "./wasm/senses.js";
import { type Vec3 } from "./common.js";
import { OdourField, Sniffer } from "./smell.js";
/** The mode of a {@link Tracker}: decide over a trail, follow it, surge upwind or cast crosswind. */
export type TrackMode = "decide" | "trail" | "surge" | "cast";
/**
 * One tracker step: the mode after it, the waypoint to walk to this step, its speed and stop distance. When a
 * decision ends, the step still walks to the deciding waypoint at the deciding speed; the new mode makes its
 * own waypoint next step.
 */
export interface TrackStep {
    mode: TrackMode;
    waypoint: {
        x: number;
        z: number;
    } | null;
    speed: number;
    stopDist: number;
    done: boolean;
    changed: boolean;
}
/** Scent tracking: decide over a ground trail, follow it, surge upwind on whiffs, cast crosswind on a loss. */
export declare class Tracker {
    readonly inner: w.Tracker;
    constructor(o: {
        rng: Rng;
    });
    /** One step; the ground scent is read at `pos`. */
    step(field: OdourField, sniffer: Sniffer, dt: number, now: number, pos: {
        x: number;
        z: number;
    }, heading: number, arrived: boolean): TrackStep;
    /** Starts a new search, casting, its first side drawn from `rng` (one draw). */
    startWith(rng: Rng): void;
    /**
     * `step` drawing from `rng`, with the host's own ground readings: `ground.find` to start deciding over a
     * trail (above 0.08), `ground.keep` to keep following one (0.03 and up). While deciding a waypoint draws
     * two numbers and the decision time three. A throw from `rng` leaves the tracker as it was.
     */
    stepWith(rng: Rng, field: OdourField, sniffer: Sniffer, dt: number, now: number, pos: {
        x: number;
        z: number;
    }, heading: number, arrived: boolean, ground: {
        find: number;
        keep: number;
    }): TrackStep;
    /** Replaces the waypoint, for a caller that keeps it out of obstacles. */
    setWaypoint(x: number, z: number): void;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
/** Options of {@link PerceptMemory}; only `rng` is required. */
export interface VisionOptions {
    /** the random source; seededRng(n) gives the same run every time */
    rng: Rng;
    /** half the horizontal field of view in rad (default 2.09, a 240 degree field) */
    halfFov?: number;
    /** metres of range per metre of object size (default 120) */
    rangePerSize?: number;
    /** a moving object is seen this many times further (default 1.5) */
    motionGain?: number;
    /** above this speed an object counts as moving, m/s (default 0.2) */
    motionSpeed?: number;
    /** share of the range left at full night, 0 to 1 (default 0.35) */
    nightFloor?: number;
    /** a remembered percept is forgotten after this many seconds unseen (default 240) */
    forgetAfter?: number;
    /** metres of memory error per square root of a minute unseen (default 0.25) */
    drift?: number;
}
/** What the caller knows of one object this frame; occlusion is answered by the caller. */
export interface Sighting {
    pos: Vec3;
    vel?: Vec3;
    size: number;
    occluded?: boolean;
    hidden?: boolean;
    fixed?: boolean;
}
/** What {@link PerceptMemory.sense} returns for one object. */
export interface Percept {
    visible: boolean;
    seen: number | null;
    salience: number;
    confidence: number;
    dist: number;
    speed: number;
}
/** Geometric vision with percept memory that drifts with sqrt(age) (Fiset 2003). */
export declare class PerceptMemory {
    readonly inner: w.PerceptMemory;
    private eye;
    private obj;
    constructor(o: VisionOptions);
    sense(id: number, eye: Vec3, facingYaw: number, s: Sighting, light: number, t: number): Percept;
    recall(id: number, now: number): {
        pos: Vec3;
        confidence: number;
    } | null;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
