/**
 * An occupancy grid of what has been seen free or occupied, and the
 * frontiers between known and unknown space to explore.
 */
import * as w from "./wasm/senses.js";
import { type Vec3 } from "./common.js";
import type { CameraArray } from "./sight.js";
/** Grid cell never observed. */
export declare const UNKNOWN = 0;
/** Grid cell seen free. */
export declare const FREE = 1;
/** Grid cell marked occupied. */
export declare const OCCUPIED = 2;
/** Options of {@link OccupancyGrid}; every field has a default. */
export interface GridOptions {
    /** cells per side (default 220) */
    cells?: number;
    /** cell size in metres (default 0.1) */
    cell?: number;
    /** obstacle inflation and free footprint in cells (default 2) */
    radius?: number;
    floorY?: number;
    headY?: number;
    maxRange?: number;
    hitsToMark?: number;
    bucket?: number;
    center?: {
        x: number;
        z: number;
    };
}
/** A frontier between free and unknown cells: its centre, distance and size in cells. */
export interface Frontier {
    x: number;
    z: number;
    dist: number;
    size: number;
}
/** Occupancy grid from eye depth renders, with A* paths and frontiers. */
export declare class OccupancyGrid {
    readonly inner: w.OccupancyGrid;
    constructor(o?: GridOptions);
    /** Depth in metres along the view ray, row 0 at the top. */
    integrate(camera: CameraArray, depth: Float32Array, width: number, height: number, far: number, agent: Vec3): void;
    mark(x: number, z: number, obstacle: boolean): void;
    freeAround(x: number, z: number): void;
    bump(x: number, z: number): void;
    at(x: number, z: number): number;
    canStand(x: number, z: number): boolean;
    path(a: {
        x: number;
        z: number;
    }, b: {
        x: number;
        z: number;
    }): {
        x: number;
        z: number;
    }[] | null;
    frontiers(p: {
        x: number;
        z: number;
    }): Frontier[];
    markDead(x: number, z: number): void;
    known(): {
        free: number;
        occupied: number;
    };
    cells(): Uint8Array;
    get revision(): number;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
