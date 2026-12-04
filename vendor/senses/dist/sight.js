/**
 * Sight: a camera's look rays, saliency with fixations (where the eyes go
 * next), and looming (something growing fast in view).
 */
import { assertReady } from "./load.js";
import { seedFrom } from "./scalar.js";
import * as w from "./wasm/senses.js";
import { opt, PKG } from "./common.js";
/** A camera at a point looking along yaw (0 is +Z) and pitch (up positive), both radians; `fov` is the vertical field of view in degrees, as three's camera holds it. */
export function cameraLook(pos, yaw, pitch, fov, aspect, near = 0.05, far = 100) {
    assertReady(PKG);
    return w.cameraLook(pos.x, pos.y, pos.z, yaw, pitch, fov, aspect, near, far);
}
/** Itti Koch saliency with top down bias and world space inhibition of return. */
export class Saliency {
    inner;
    constructor(o) {
        assertReady(PKG);
        const c = o.channels ?? {};
        this.inner = new w.Saliency(Float64Array.from([o.width, o.height, o.gain, o.threshold, o.fixationMedian, o.iorSeconds, o.snapAngle, o.groundY, c.intensity, c.blueYellow, c.edges, c.motion].map(opt)), seedFrom(o.rng));
    }
    get mapWidth() {
        return this.inner.mapWidth;
    }
    get mapHeight() {
        return this.inner.mapHeight;
    }
    /** RGBA frame, row 0 at the top. Returns the map (mapWidth by mapHeight). */
    update(frame, width, height, now, camera) {
        const f = frame instanceof Uint8Array ? frame : new Uint8Array(frame.buffer, frame.byteOffset, frame.byteLength);
        return this.inner.update(f, width, height, now, camera);
    }
    map() {
        return this.inner.map();
    }
    /** Sets the gain on the summed channels, as a host that tunes it live does. */
    setGain(gain) {
        this.inner.setGain(gain);
    }
    /** Top down bias for the next update: `weight * exp(-d^2 / 6)` around the point's projection. */
    biasPoint(p, weight) {
        this.inner.biasPoint(p.x, p.y, p.z, weight);
    }
    biasUv(u, v, weight) {
        this.inner.biasUv(u, v, weight);
    }
    inhibit(dir, until) {
        this.inner.inhibit(dir.x, dir.y, dir.z, until);
    }
    get inhibited() {
        return this.inner.inhibited();
    }
    ready(now) {
        return this.inner.ready(now);
    }
    winner() {
        const r = this.inner.winner();
        return r.length ? { index: r[0], value: r[1] } : null;
    }
    shift(now, camera, objects, arousal) {
        const p = new Float64Array(objects.length * 3);
        objects.forEach((o, i) => p.set([o.x, o.y, o.z], i * 3));
        const r = this.inner.shift(now, camera, p, arousal);
        if (!r.length)
            return null;
        const g = (i) => r[i];
        return { x: g(0), y: g(1), value: g(2), point: { x: g(3), y: g(4), z: g(5) }, object: g(6) };
    }
    free() {
        this.inner.free();
    }
}
/** Looming detector keyed by small integer ids; `observe` returns the tau of a startle or null. */
export class Looming {
    inner;
    constructor(o = {}) {
        assertReady(PKG);
        this.inner = new w.Loom(o.tau ?? 0.6, o.minAngle ?? 0.04, o.maxGap ?? 0.3, o.refractory ?? 2.5);
    }
    observe(id, size, dist, now) {
        const t = this.inner.observe(id, size, dist, now);
        return Number.isNaN(t) ? null : t;
    }
    forget(id) {
        this.inner.forget(id);
    }
    /** Sets the startle threshold in seconds, as a host that scales it by temperament does each frame. */
    setTau(tau) {
        this.inner.setTau(tau);
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
