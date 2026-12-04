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
    pack(sources) {
        if (this.buf.length !== sources.length * 4)
            this.buf = new Float64Array(sources.length * 4);
        sources.forEach((s, i) => this.buf.set([s.id, s.x, s.z, s.strength], i * 4));
        return this.buf;
    }
    step(dt, sources) {
        this.inner.step(dt, this.pack(sources));
    }
    /**
     * `step` drawing from `rng`, a stream the host shares with its other systems, in the order the wind's
     * noise, then per new puff its two offsets and its two starting noises, then per puff from the last
     * its two noise steps. A throw from `rng` leaves the field as it was.
     */
    stepWith(rng, dt, sources) {
        this.inner.stepWith(dt, this.pack(sources), rng);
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
    /** Starts the wind's noise again from `rng` (one Gaussian, two draws), for a host that made its wind on its own stream. */
    startWindWith(rng) {
        this.inner.startWindWith(rng);
    }
    /** Multiplies the whole trail by `k`, for a host that works out its own decay factor. */
    scaleTrail(k) {
        this.inner.scaleTrail(k);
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
    /** The wind's heading in radians, meandering about `windHeading`; kept when the wind speed is 0. */
    get windAngle() {
        return this.inner.windAngle();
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
    /**
     * The sniff clock alone on `rng` (a bout's length, then the gap to the next bout): true when a sniff is
     * due, and the caller samples both nostrils and calls `take`. A throw from `rng` leaves the clock as it was.
     */
    clockWith(rng, dt, active) {
        return this.inner.clockWith(dt, active, rng);
    }
    /** One sniff's nostril readings; true on a whiff (above 0.03 and 1.4 times the running mean). */
    take(now, left, right) {
        return this.inner.take(now, left, right);
    }
    /** Sets the sniff rate and the bout rate, in Hz. */
    setRates(sniffHz, boutHz) {
        this.inner.setRates(sniffHz, boutHz);
    }
    whiff(now, window = 0.9) {
        return this.inner.whiff(now, window);
    }
    /** The last sniff's readings, the running mean, the last whiff's time, and the seconds left in the bout (0 between bouts). */
    state() {
        const s = this.inner.state();
        const g = (i) => s[i];
        return { left: g(0), right: g(1), conc: g(2), mean: g(3), whiffT: g(4), inBout: g(5) };
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
