/**
 * Cue learning: a cue to action value table updated by reward through an
 * eligibility trace, with offers of actions the learner has not tried.
 */
import { assertReady } from "./load.js";
import * as w from "./wasm/drives.js";
import { opt, PKG, seedFrom } from "./common.js";
const cfgArray = (o) => Float64Array.from([o.alpha, o.theta, o.traceSeconds, o.inhibitionDecay, o.offerRate, o.ignore, o.cueMu, o.cueTau, o.noise, o.refusals].map(opt));
/** Cue learning with associability, eligibility traces and decaying inhibition. */
export class CueLearner {
    inner;
    actions;
    index;
    constructor(o) {
        assertReady(PKG);
        this.actions = o.actions;
        this.index = new Map(o.actions.map((a, i) => [a, i]));
        this.inner = new w.CueLearner(o.actions.length, cfgArray(o), seedFrom(o.rng));
    }
    need(a) {
        const i = this.index.get(a);
        if (i === undefined)
            throw new Error(`${PKG}: no action named ${String(a)}`);
        return i;
    }
    /** Replaces the settings; cues, weights and the trace stay. Settings left out go back to their defaults. */
    configure(o) {
        this.inner.configure(cfgArray(o));
    }
    flags(list) {
        const f = new Uint8Array(this.actions.length);
        if (list)
            for (const a of list)
                f[this.need(a)] = 1;
        else
            f.fill(1);
        return f;
    }
    respond(cue, now, o = {}) {
        return this.decode(this.inner.respond(cue, now, o.distraction ?? 0, o.trainability ?? 0, o.watched ?? true, this.flags(o.offerable)));
    }
    /** Adds a cue when new, drawing its starting weights from `rng`, a stream the host shares with its other systems. */
    ensureWith(rng, cue) {
        this.inner.ensureWith(cue, rng);
    }
    /**
     * `respond` drawing from `rng`, in the order a new cue's weights, the refusal, one draw per action,
     * the offer coin and the offer, then the latency. If `rng` throws, the learner is left as it was.
     */
    respondWith(rng, cue, now, o = {}) {
        return this.decode(this.inner.respondWith(cue, now, o.distraction ?? 0, o.trainability ?? 0, o.watched ?? true, this.flags(o.offerable), rng));
    }
    /** An act sampled from the offer history among `offerable` (default all), drawing from `rng`; null when none is allowed. */
    sampleOfferWith(rng, offerable) {
        const i = this.inner.sampleOfferWith(this.flags(offerable), rng);
        return i < 0 ? null : this.actions[i];
    }
    decode(r) {
        const g = (i) => r[i];
        if (g(0) === 0)
            return { kind: "ignored", latency: g(3) };
        if (g(0) === 1)
            return { kind: "none", latency: g(3) };
        return { kind: "act", action: this.actions[g(1)], offered: g(2) === 1, latency: g(3) };
    }
    markDone(action, now) {
        this.inner.markDone(this.need(action), now);
    }
    offerTrick(action, now) {
        this.inner.offerTrick(this.need(action), now);
    }
    reward(r, now, trainability = 0) {
        const x = this.inner.reward(r, now, trainability);
        if (!x.length)
            return null;
        const cues = this.inner.cues();
        const c = x[0];
        return { cue: c >= 0 ? (cues[c] ?? null) : null, action: this.actions[x[1]], value: x[2], credit: x[3], before: x[4], age: x[5] };
    }
    decay(dt) {
        this.inner.decay(dt);
    }
    value(cue, action) {
        const c = this.inner.cueIndex(cue);
        return c < 0 ? 0 : this.inner.value(c, this.need(action));
    }
    /** Sets a prior: excitation `w` for a cue and action. */
    prior(cue, action, wgt) {
        const c = this.inner.ensure(cue);
        const a = this.need(action);
        this.inner.setWeight(c, a, wgt, this.inner.inhibition(c, a));
    }
    setOffer(action, v) {
        this.inner.setOffer(this.need(action), v);
    }
    /** Every cue's weights, inhibition and associability and every offer, read in one call. */
    toJSON() {
        const t = this.inner.table();
        const n = this.actions.length;
        // no prototype: a cue named __proto__ or constructor is an ordinary key
        const cues = Object.create(null);
        this.inner.cues().forEach((name, c) => {
            const o = c * (2 * n + 1);
            const wv = {};
            const nv = {};
            this.actions.forEach((a, i) => {
                wv[a] = t[o + i];
                nv[a] = t[o + n + i];
            });
            cues[name] = { w: wv, n: nv, associability: t[o + 2 * n] };
        });
        const base = t.length - n;
        const offer = Object.fromEntries(this.actions.map((a, i) => [a, t[base + i]]));
        return { ver: 1, cues, offer };
    }
    load(s) {
        if (s.ver !== 1)
            throw new Error(`${PKG}: learner state version ${String(s.ver)} is not 1`);
        for (const [name, row] of Object.entries(s.cues)) {
            const c = this.inner.ensure(name);
            this.actions.forEach((a, i) => this.inner.setWeight(c, i, row.w[a] ?? 0, row.n[a] ?? 0));
            this.inner.setAssociability(c, row.associability);
        }
        this.actions.forEach((a, i) => this.inner.setOffer(i, s.offer[a] ?? 0.15));
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
