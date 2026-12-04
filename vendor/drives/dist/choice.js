/**
 * Behaviour choice: options scored from the drives, sampled among the best
 * with a reason kept for each decision, and goal boosts that favour one.
 */
import { assertReady } from "./load.js";
import * as w from "./wasm/drives.js";
import { opt, PKG, seedFrom } from "./common.js";
const REASONS = ["hold", "top", "sampled", "reactive", "forced", "argmax", "fired"];
const cfgArray = (o) => Float64Array.from([o.temperature, o.commitment, o.dwellMu, o.dwellTau, o.reactMu, o.reactTau, o.reactMargin, o.sample, o.noise, o.reactScale].map(opt));
/** Softmax with commitment and reactive latencies; every decision has a why. */
export class Chooser {
    inner;
    options;
    index;
    u;
    r;
    constructor(o) {
        assertReady(PKG);
        this.options = o.options;
        this.index = new Map(o.options.map((b, i) => [b, i]));
        const start = o.start === undefined ? 0 : (this.index.get(o.start) ?? -1);
        if (start < 0)
            throw new Error(`${PKG}: start option ${String(o.start)} is not in the list`);
        this.inner = new w.Chooser([...o.options], cfgArray(o), seedFrom(o.rng), start);
        this.u = new Float64Array(o.options.length);
        this.r = new Uint8Array(o.options.length);
    }
    get current() {
        return this.options[this.inner.current];
    }
    /** The executor reports the current act finished. */
    markDone() {
        this.inner.markDone();
    }
    get done() {
        return this.inner.isDone;
    }
    /** Switches now (a cue, a command); the done flag resets and a new dwell is drawn. */
    set(id, now) {
        this.inner.set(this.need(id), now);
    }
    need(id) {
        const i = this.index.get(id);
        if (i === undefined)
            throw new Error(`${PKG}: no option named ${String(id)}`);
        return i;
    }
    /** Replaces the settings; the stream, options and state stay. Settings left out go back to their defaults. */
    configure(o) {
        this.inner.configure(cfgArray(o));
    }
    /** Switches now drawing the dwell from `rng`, a stream the host shares with its other systems. */
    setWith(rng, id, now) {
        this.inner.setWith(this.need(id), now, rng);
    }
    /** Drops a pending switch; the current act holds. */
    cancel() {
        this.inner.cancel();
    }
    load(utilities, reactive, forced) {
        this.u.fill(0);
        this.r.fill(0);
        for (const [k, v] of Object.entries(utilities)) {
            const i = this.index.get(k);
            if (i !== undefined)
                this.u[i] = Number.isFinite(v) ? Math.max(0, v) : 0;
        }
        for (const k of reactive)
            this.r[this.need(k)] = 1;
        return forced === undefined ? -1 : this.need(forced);
    }
    /** One update. Options missing from `utilities` score 0. */
    update(now, utilities, reactive = [], forced) {
        const f = this.load(utilities, reactive, forced);
        return this.decode(this.inner.update(now, this.u, this.r, f));
    }
    /**
     * `update` drawing from `rng` instead of the chooser's own stream, in the
     * order the sample, the dwell, then the latency. If `rng` throws, the
     * chooser is left as it was and the error is rethrown.
     */
    updateWith(rng, now, utilities, reactive = [], forced) {
        const f = this.load(utilities, reactive, forced);
        return this.decode(this.inner.updateWith(now, this.u, this.r, f, rng));
    }
    decode(d) {
        const g = (i) => d[i];
        const name = (i) => this.options[i];
        return {
            current: name(g(0)),
            switched: g(1) === 1,
            pending: g(2) >= 0 ? { id: name(g(2)), at: g(3), latency: g(10) } : null,
            reason: REASONS[g(4)],
            id: name(g(5)),
            utility: g(6),
            best: name(g(7)),
            bestUtility: g(8),
            probability: g(9),
            why: this.inner.why,
            utilities: Object.fromEntries(this.options.map((b, i) => [b, this.u[i]])),
        };
    }
    /** When the chooser samples again; setting it moves the next look. */
    get dwellUntil() {
        return this.inner.dwellUntil;
    }
    set dwellUntil(t) {
        this.inner.dwellUntil = t;
    }
    setTemperature(t, commitment) {
        this.inner.setTemperature(t, commitment);
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
/**
 * A goal set by a slow deliberation (a language model, a planner): adds a
 * bonus to one option's utility until it expires. Model agnostic.
 */
export class GoalBoost {
    bonus;
    goal = null;
    constructor(bonus = 0.35) {
        this.bonus = bonus;
    }
    set(id, now, seconds, why) {
        this.goal = { id, until: now + seconds, why };
    }
    /** The goal in force at `now` (its act, when it expires, why), or null once it expired. */
    current(now) {
        if (this.goal && this.goal.until < now)
            this.goal = null;
        return this.goal;
    }
    apply(now, u) {
        const g = this.current(now);
        if (g && u[g.id] !== undefined)
            u[g.id] = u[g.id] + this.bonus;
        return u;
    }
}
