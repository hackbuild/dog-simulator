/** Default step height in metres: tops up to this far above the feet are walked onto. */
export declare const STEP_UP = 0.36;
/** A point or velocity with x, y and z, such as a three Vector3. */
export interface Vec3Like {
    x: number;
    y: number;
    z: number;
}
interface Base {
    enabled: boolean;
    /** pushes sideways only, never stood on (props, tall walls) */
    wall?: boolean;
    /** motion of the collider this frame, carried to actors standing on it */
    dx: number;
    dy: number;
    dz: number;
    minY: number;
    maxY: number;
    id?: string;
}
/** An axis aligned box collider, made by `box` or `wallBox`. */
export interface BoxCollider extends Base {
    kind: "box";
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
}
/** A vertical cylinder collider, made by `cyl` or `wallCyl`. */
export interface CylCollider extends Base {
    kind: "cyl";
    x: number;
    z: number;
    r: number;
}
/** A box or cylinder the world moves actors against. */
export type Collider = BoxCollider | CylCollider;
/** A box with its top at `topY`, `w` wide on x and `d` deep on z. */
export declare function box(cx: number, topY: number, cz: number, w: number, d: number, thick?: number): BoxCollider;
/** A cylinder with its top at `topY` and radius `r`, `thick` metres tall. */
export declare function cyl(x: number, topY: number, z: number, r: number, thick?: number): CylCollider;
/** A box from `y0` to `y1` that only pushes sideways and is never stood on. */
export declare function wallBox(cx: number, cz: number, w: number, d: number, y0: number, y1?: number): BoxCollider;
/** A cylinder from `y0` to `y1` that only pushes sideways and is never stood on. */
export declare function wallCyl(x: number, z: number, r: number, y0: number, y1?: number): CylCollider;
/** Moves a collider and records the motion for carry. */
export declare function moveCollider(c: Collider, dx: number, dy: number, dz: number): void;
/** A capsule the world moves: feet position, velocity, radius and height, with ground and contact flags it writes back. */
export interface Actor {
    /** feet position */
    pos: Vec3Like;
    vel: Vec3Like;
    radius: number;
    height: number;
    grounded?: boolean;
    groundC?: Collider | null;
    /** impact speed of the last landing, 0 when none this step */
    landed?: number;
    hitWall?: boolean;
}
/** Step height and substep limits of a `World`. */
export interface WorldOptions {
    /** the highest ledge a body steps up onto, m (default 0.36) */
    stepUp?: number;
    /** most substeps per step; a long step is cut into this many at most (default 6) */
    maxSubsteps?: number;
    /** metres per substep at most (default 0.3) */
    substepLength?: number;
}
/** Moves capsule actors against box and cylinder colliders with step up, ceilings, wall sliding and platform carry. */
export declare class World {
    colliders: Collider[];
    readonly stepUp: number;
    readonly maxSubsteps: number;
    readonly substepLength: number;
    constructor(colliders: Collider[], o?: WorldOptions);
    /** The highest walkable top under (x, z) not above maxY. */
    ground(x: number, z: number, maxY?: number, r?: number): {
        y: number;
        c: Collider;
    } | null;
    /** Moves an actor one step: carry from the platform under it, then substeps. */
    step(a: Actor, dt: number): void;
    /** Clears the per frame motion of every collider; call once per frame after stepping actors. */
    endFrame(): void;
    private sub;
    private wall;
}
export {};
