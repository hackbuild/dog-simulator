/**
 * Cue learning: a cue to action value table updated by reward through an
 * eligibility trace, with offers of actions the learner has not tried.
 */
import { assertReady } from "./load.js";
import * as w from "./wasm/drives.js";
import { opt, PKG, seedFrom } from "./common.js";
import { load } from "./index.js";
/** Cue learning with associability, eligibility traces and decaying inhibition. */
export class CueLearner {
    inner;
    actions;
    index;
    constructor(o) {
        assertReady(PKG);
        this.actions = o.actions;
        this.index = new Map(o.actions.map((a, i) => [a, i]));
        this.inner = new w.CueLearner(o.actions.length, Float64Array.from([o.alpha, o.theta, o.traceSeconds, o.inhibitionDecay, o.offerRate, o.ignore, o.cueMu, o.cueTau, o.noise].map(opt)), seedFrom(o.rng));
    }
    need(a) {
        const i = this.index.get(a);
        if (i === undefined)
            throw new Error(`${PKG}: no action named ${String(a)}`);
        return i;
    }
    respond(cue, now, o = {}) {
        const off = new Uint8Array(this.actions.length);
        if (o.offerable)
            for (const a of o.offerable)
                off[this.need(a)] = 1;
        else
            off.fill(1);
        const r = this.inner.respond(cue, now, o.distraction ?? 0, o.trainability ?? 0, o.watched ?? true, off);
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
        return { cue: c >= 0 ? (cues[c] ?? null) : null, action: this.actions[x[1]], value: x[2], credit: x[3] };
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
    toJSON() {
        const cues = {};
        this.inner.cues().forEach((name, c) => {
            const wv = {};
            const nv = {};
            this.actions.forEach((a, i) => {
                wv[a] = this.inner.excitation(c, i);
                nv[a] = this.inner.inhibition(c, i);
            });
            cues[name] = { w: wv, n: nv, associability: this.inner.associability(c) };
        });
        const offer = Object.fromEntries(this.actions.map((a, i) => [a, this.inner.offer(i)]));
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
