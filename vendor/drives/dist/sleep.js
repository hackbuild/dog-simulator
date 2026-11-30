/**
 * Sleep: stages from awake to deep and back, driven by pressure and the
 * body clock.
 */
import { assertReady } from "./load.js";
import * as w from "./wasm/drives.js";
import { opt, PKG, seedFrom } from "./common.js";
const STAGES = ["awake", "onset", "nrem", "rem", "wake"];
/** Sleep pressure, body clock and the stage machine of one sleep. */
export class Sleep {
    inner;
    constructor(o) {
        assertReady(PKG);
        this.inner = new w.Sleep(Float64Array.from([o.up, o.down, o.nrem, o.rem, o.wake, o.enough].map(opt)), o.pressure ?? 0.25, seedFrom(o.rng));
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
