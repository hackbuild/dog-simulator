import type { Collider, World } from "./world.js";
/** A point on the ground plane. */
export interface Spot {
    x: number;
    z: number;
}
/** Grid, actor size and search area for `planPath`. */
export interface PlanOptions {
    /** grid cell, metres (0.2) */
    cell?: number;
    /** actor radius, metres (0.3) */
    radius?: number;
    /** extra clearance kept from colliders, metres (0.12) */
    margin?: number;
    /** feet height the actor walks at, metres (0) */
    y?: number;
    /** actor height; colliders wholly above `y + height` do not block (1.7) */
    height?: number;
    /** tops up to `y + stepUp` are walked over (the world's stepUp, else 0.36) */
    stepUp?: number;
    /** search area; default the box round every enabled collider and both ends */
    bounds?: {
        minX: number;
        maxX: number;
        minZ: number;
        maxZ: number;
    };
    /** cells at most; a larger grid fails with reason `too-large` (250000) */
    maxCells?: number;
}
/** The waypoints of a plan, or why there is none: `goal-blocked`, `no-way` or `too-large`. */
export type PlanResult = {
    ok: true;
    waypoints: Spot[];
    cells: number;
    why: string;
} | {
    ok: false;
    reason: "goal-blocked" | "no-way" | "too-large";
    waypoints: [];
    cells: number;
    why: string;
};
/** Colliders that block an actor at feet height `y` (walls, tops above the step, not overhead ones). */
export declare function blockers(colliders: readonly Collider[], y?: number, height?: number, stepUp?: number): Collider[];
/** True when an actor of the planner's radius plus margin fits at (x, z). */
export declare function clearAt(block: readonly Collider[], x: number, z: number, pad: number): boolean;
/**
 * A path from `from` to `to` round the colliders of `world` (a `World` or a
 * collider list), as waypoints after `from` ending exactly at `to`. On
 * failure `ok` is false and `reason` says why: the goal stands inside a
 * collider grown by the pad, no way exists on the grid, or the grid would
 * exceed `maxCells`.
 */
export declare function planPath(world: World | readonly Collider[], from: Spot, to: Spot, o?: PlanOptions): PlanResult;
