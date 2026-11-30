/**
 * Smell: an odour field of sources that spread and fade, and a sniffer that
 * samples it and follows the gradient.
 */
import { assertReady } from "./load.js";
import { seedFrom } from "./scalar.js";
import * as w from "./wasm/senses.js";
import { opt, PKG } from "./common.js";
/** Puff plume in a meandering wind plus a ground trail grid. */
export class OdourField {
    inner;
    buf = new Float64Array(0);
    constructor(o) {
        assertReady(PKG);
        this.inner = new w.OdourField(Float64Array.from([o.size, o.cells, o.maxPuffs, o.puffLife, o.bounds, o.puffRate, o.wind, o.meander, o.windHeading].map(opt)), seedFrom(o.rng));
    }
    setWind(speed, meander) {
        this.inner.setWind(speed, meander);
    }
    setPuffRate(rate) {
        this.inner.setPuffRate(rate);
    }
    step(dt, sources) {
        if (this.buf.length !== sources.length * 4)
            this.buf = new Float64Array(sources.length * 4);
        sources.forEach((s, i) => this.buf.set([s.id, s.x, s.z, s.strength], i * 4));
        this.inner.step(dt, this.buf);
    }
    clearPuffs() {
        this.inner.clearPuffs();
    }
    concentration(x, z) {
        return this.inner.concentration(x, z);
    }
    puffConcentration(x, z) {
        return this.inner.puffConcentration(x, z);
    }
    groundConcentration(x, z) {
        return this.inner.groundConcentration(x, z);
    }
    deposit(x, z, amount, now) {
        this.inner.deposit(x, z, amount, now);
    }
    /** Fades the trail by `elapsed / halflife` halvings. */
    decayTrail(elapsed, halflife) {
        this.inner.decayTrail(elapsed, halflife);
    }
    trailDirection(x, z, prev) {
        const r = this.inner.trailDirection(x, z, prev?.x ?? Number.NaN, prev?.z ?? Number.NaN);
        return r.length ? { x: r[0], z: r[1] } : null;
    }
    /** x, z, age, mass per puff */
    puffs() {
        return this.inner.puffs();
    }
    get puffCount() {
        return this.inner.puffCount;
    }
    wind() {
        const r = this.inner.wind();
        return { x: r[0], z: r[1] };
    }
    trail() {
        return this.inner.trail();
    }
    free() {
        this.inner.free();
    }
}
/** Two nostril sniffing in bouts (Craven 2010; Thesen 1993: 6 Hz while tracking). */
export class Sniffer {
    inner;
    constructor(o) {
        assertReady(PKG);
        this.inner = new w.Sniffer(o.sniffHz ?? 6, o.boutHz ?? 1, seedFrom(o.rng));
    }
    /** Returns true when a sniff was taken. `side` is the offset to the left nostril. */
    tick(field, dt, now, active, nose, side) {
        return this.inner.tick(field.inner, dt, now, active, nose.x, nose.z, side.x, side.z);
    }
    whiff(now, window = 0.9) {
        return this.inner.whiff(now, window);
    }
    state() {
        const s = this.inner.state();
        const g = (i) => s[i];
        return { left: g(0), right: g(1), conc: g(2), mean: g(3), whiffT: g(4) };
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
