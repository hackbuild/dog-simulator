/**
 * An occupancy grid of what has been seen free or occupied, and the
 * frontiers between known and unknown space to explore.
 */
import { assertReady } from "./load.js";
import * as w from "./wasm/senses.js";
import { opt, PKG } from "./common.js";
/** Grid cell never observed. */
export const UNKNOWN = 0;
/** Grid cell seen free. */
export const FREE = 1;
/** Grid cell marked occupied. */
export const OCCUPIED = 2;
/** Occupancy grid from eye depth renders, with A* paths and frontiers. */
export class OccupancyGrid {
    inner;
    constructor(o = {}) {
        assertReady(PKG);
        const c = o.center ?? { x: 0, z: 0 };
        this.inner = new w.OccupancyGrid(Float64Array.from([o.cells, o.cell, o.radius, o.floorY, o.headY, o.maxRange, o.hitsToMark, o.bucket].map(opt)), c.x, c.z);
    }
    /** Depth in metres along the view ray, row 0 at the top. */
    integrate(camera, depth, width, height, far, agent) {
        this.inner.integrate(camera, depth, width, height, far, agent.x, agent.y, agent.z);
    }
    mark(x, z, obstacle) {
        this.inner.mark(x, z, obstacle);
    }
    freeAround(x, z) {
        this.inner.freeAround(x, z);
    }
    bump(x, z) {
        this.inner.bump(x, z);
    }
    at(x, z) {
        return this.inner.at(x, z);
    }
    canStand(x, z) {
        return this.inner.canStand(x, z);
    }
    path(a, b) {
        const r = this.inner.path(a.x, a.z, b.x, b.z);
        if (!r.length)
            return null;
        const out = [];
        for (let i = 0; i < r.length; i += 2)
            out.push({ x: r[i], z: r[i + 1] });
        return out;
    }
    frontiers(p) {
        const r = this.inner.frontiers(p.x, p.z);
        const out = [];
        for (let i = 0; i < r.length; i += 4)
            out.push({ x: r[i], z: r[i + 1], dist: r[i + 2], size: r[i + 3] });
        return out;
    }
    markDead(x, z) {
        this.inner.markDead(x, z);
    }
    known() {
        const r = this.inner.known();
        return { free: r[0], occupied: r[1] };
    }
    cells() {
        return this.inner.cells();
    }
    get revision() {
        return this.inner.revision;
    }
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free() {
        this.inner.free();
    }
}
