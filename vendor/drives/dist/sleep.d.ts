/**
 * Sleep: stages from awake to deep and back, driven by pressure and the
 * body clock.
 */
import * as w from "./wasm/drives.js";
import { type Rng } from "./common.js";
/** The stage of the sleep machine. */
export type SleepStage = "awake" | "onset" | "nrem" | "rem" | "wake";
/** Sleep pressure, body clock and the stage machine of one sleep. */
export declare class Sleep {
    readonly inner: w.Sleep;
    constructor(o: {
        rng: Rng;
        pressure?: number;
        up?: number;
        down?: number;
        nrem?: number;
        rem?: number;
        wake?: number;
        enough?: number;
    });
    get pressure(): number;
    set pressure(p: number);
    get stage(): SleepStage;
    pressureStep(gameHours: number, activity?: number): void;
    sleepiness(hour: number): number;
    fatigue(hour: number, running?: boolean): number;
    lieDown(negative?: boolean): void;
    wakeUp(): void;
    /** Returns true when the sleep ended on its own. */
    step(gameMinutes: number, hour: number, negative?: boolean): boolean;
    sample(): void;
    hypnogram(): SleepStage[];
    wakeThreshold(): number;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
