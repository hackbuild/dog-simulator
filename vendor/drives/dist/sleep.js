/**
 * Sleep: stages from awake to deep and back, driven by pressure and the
 * body clock.
 */
import { assertReady } from "./load.js";
import * as w from "./wasm/drives.js";
import { opt, PKG, seedFrom } from "./common.js";
const STAGES = ["awake", "onset", "nrem", "rem", "wake"];
const cfgArray = (o) => Float64Array.from([o.up, o.down, o.nrem, o.rem, o.wake, o.enough].map(opt));
/** Sleep pressure, body clock and the stage machine of one sleep. */
export class Sleep {
    inner;
    constructor(o) {
        assertReady(PKG);
        this.inner = new w.Sleep(cfgArray(o), o.pressure ?? 0.25, seedFrom(o.rng));
    }
    /** Replaces the config: every field not given goes back to its default. */
    configure(o) {
        this.inner.configure(cfgArray(o));
    }
    /** Game minutes spent in the current stage. */
    get stageT() {
        return this.inner.stageT;
    }
    get pressure() {
        return this.inner.pressure;
    }
    set pressure(p) {
        this.inner.pressure = p;
    }
    get stage() {
        return STAGES[this.inner.stage];
    }
    pressureStep(gameHours, activity = 1) {
        this.inner.pressureStep(gameHours, activity);
    }
    sleepiness(hour) {
        return this.inner.sleepiness(hour);
    }
    fatigue(hour, running = false) {
        return this.inner.fatigue(hour, running);
    }
    lieDown(negative = false) {
        this.inner.lieDown(negative);
    }
    wakeUp() {
        this.inner.wakeUp();
    }
    /** lieDown drawing from `rng` instead of the stream seeded at construction. */
    lieDownWith(rng, negative = false) {
        this.inner.lieDownWith(negative, rng);
    }
    /**
     * step drawing from `rng` instead of its own stream, with the body clock
     * value (0 to 1) given in place of the hour: a host that shares one random
     * stream across its systems keeps its draw order. Returns true when the
     * sleep ended on its own.
     */
    stepWith(rng, gameMinutes, clock, negative = false) {
        return this.inner.stepWith(gameMinutes, clock, negative, rng);
    }
    /** Returns true when the sleep ended on its own. */
    step(gameMinutes, hour, negative = false) {
        return this.inner.step(gameMinutes, hour, negative);
    }
    sample() {
        this.inner.sample();
    }
    hypnogram() {
        return Array.from(this.inner.hypnogram(), (i) => STAGES[i]);
    }
    wakeThreshold() {
        return this.inner.wakeThreshold();
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
