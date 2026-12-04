/**
 * Tracking: a tracker that keeps one target, and a memory of percepts that
 * fades what has not been seen for a while.
 */
import { assertReady } from "./load.js";
import { seedFrom } from "./scalar.js";
import * as w from "./wasm/senses.js";
import { opt, PKG } from "./common.js";
import { OdourField, Sniffer } from "./smell.js";
const MODES = ["decide", "trail", "surge", "cast"];
function trackStep(r) {
    const g = (i) => r[i];
    return { mode: MODES[g(0)], waypoint: g(1) ? { x: g(2), z: g(3) } : null, speed: g(4), stopDist: g(5), done: g(6) === 1, changed: g(7) === 1 };
}
/** Scent tracking: decide over a ground trail, follow it, surge upwind on whiffs, cast crosswind on a loss. */
export class Tracker {
    inner;
    constructor(o) {
        assertReady(PKG);
        this.inner = new w.Tracker(seedFrom(o.rng));
    }
    /** One step; the ground scent is read at `pos`. */
    step(field, sniffer, dt, now, pos, heading, arrived) {
        return trackStep(this.inner.step(field.inner, sniffer.inner, dt, now, pos.x, pos.z, heading, arrived));
    }
    /** Starts a new search, casting, its first side drawn from `rng` (one draw). */
    startWith(rng) {
        this.inner.startWith(rng);
    }
    /**
     * `step` drawing from `rng`, with the host's own ground readings: `ground.find` to start deciding over a
     * trail (above 0.08), `ground.keep` to keep following one (0.03 and up). While deciding a waypoint draws
     * two numbers and the decision time three. A throw from `rng` leaves the tracker as it was.
     */
    stepWith(rng, field, sniffer, dt, now, pos, heading, arrived, ground) {
        return trackStep(this.inner.stepWith(field.inner, sniffer.inner, dt, now, pos.x, pos.z, heading, arrived, ground.find, ground.keep, rng));
    }
    /** Replaces the waypoint, for a caller that keeps it out of obstacles. */
    setWaypoint(x, z) {
        this.inner.setWaypoint(x, z);
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
/** Geometric vision with percept memory that drifts with sqrt(age) (Fiset 2003). */
export class PerceptMemory {
    inner;
    eye = new Float64Array(3);
    obj = new Float64Array(10);
    constructor(o) {
        assertReady(PKG);
        this.inner = new w.PerceptMemory(Float64Array.from([o.halfFov, o.rangePerSize, o.motionGain, o.motionSpeed, o.nightFloor, o.forgetAfter, o.drift].map(opt)), seedFrom(o.rng));
    }
    sense(id, eye, facingYaw, s, light, t) {
        this.eye.set([eye.x, eye.y, eye.z]);
        const v = s.vel ?? { x: 0, y: 0, z: 0 };
        this.obj.set([s.pos.x, s.pos.y, s.pos.z, v.x, v.y, v.z, s.size, s.occluded ? 1 : 0, s.hidden ? 1 : 0, s.fixed ? 1 : 0]);
        const r = this.inner.sense(id, this.eye, facingYaw, this.obj, light, t);
        const g = (i) => r[i];
        return { visible: g(0) === 1, seen: Number.isNaN(g(1)) ? null : g(1), salience: g(2), confidence: g(3), dist: g(4), speed: g(5) };
    }
    recall(id, now) {
        const r = this.inner.recall(id, now);
        if (!r.length)
            return null;
        const g = (i) => r[i];
        return { pos: { x: g(0), y: g(1), z: g(2) }, confidence: g(3) };
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
