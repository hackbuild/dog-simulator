/**
 * Sleep: stages from awake to deep and back, driven by pressure and the
 * body clock.
 */
import * as w from "./wasm/drives.js";
import { type Rng } from "./common.js";
/** The stage of the sleep machine. */
export type SleepStage = "awake" | "onset" | "nrem" | "rem" | "wake";
/** The tunable lengths and rates of the sleep machine; a missing field keeps the default. */
export interface SleepConfig {
    up?: number;
    down?: number;
    nrem?: number;
    rem?: number;
    wake?: number;
    enough?: number;
}
/** Sleep pressure, body clock and the stage machine of one sleep. */
export declare class Sleep {
    readonly inner: w.Sleep;
    constructor(o: {
        rng: Rng;
        pressure?: number;
    } & SleepConfig);
    /** Replaces the config: every field not given goes back to its default. */
    configure(o: SleepConfig): void;
    /** Game minutes spent in the current stage. */
    get stageT(): number;
    get pressure(): number;
    set pressure(p: number);
    get stage(): SleepStage;
    pressureStep(gameHours: number, activity?: number): void;
    sleepiness(hour: number): number;
    fatigue(hour: number, running?: boolean): number;
    lieDown(negative?: boolean): void;
    wakeUp(): void;
    /** lieDown drawing from `rng` instead of the stream seeded at construction. */
    lieDownWith(rng: Rng, negative?: boolean): void;
    /**
     * step drawing from `rng` instead of its own stream, with the body clock
     * value (0 to 1) given in place of the hour: a host that shares one random
     * stream across its systems keeps its draw order. Returns true when the
     * sleep ended on its own.
     */
    stepWith(rng: Rng, gameMinutes: number, clock: number, negative?: boolean): boolean;
    /** Returns true when the sleep ended on its own. */
    step(gameMinutes: number, hour: number, negative?: boolean): boolean;
    sample(): void;
    hypnogram(): SleepStage[];
    wakeThreshold(): number;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
