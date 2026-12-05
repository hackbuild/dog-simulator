/** A circle part of a footprint, centre and radius in metres. */
export interface Circle {
    x: number;
    z: number;
    r: number;
}
/** A capsule part of a footprint: a segment from a to b grown by radius `r`. */
export interface Capsule {
    ax: number;
    az: number;
    bx: number;
    bz: number;
    r: number;
}
/** An obstacle on the ground as circles and capsules, such as a bench with two ends. */
export interface Footprint {
    id: string;
    parts: (Circle | Capsule)[];
}
/** Surface distance from (x, z) to a footprint and the outward normal there. */
export declare function nearest(fp: Footprint, x: number, z: number): {
    dist: number;
    nx: number;
    nz: number;
};
/** The flat state of one agent that every steerer reads: position, velocity, radius and priority. */
export interface AgentState {
    id: string;
    x: number;
    z: number;
    vx: number;
    vz: number;
    radius: number;
    /** higher goes first; equal priorities break by id */
    priority?: number;
    /** true when the agent is walking to a goal */
    moving?: boolean;
}
/** Speed, clearance, passing side, stall and yield settings of a `Steerer`. */
export interface SteerOptions {
    /** cruise speed m/s */
    speed?: number;
    /** within this distance of the goal it stops, m (default 0.3) */
    stopDist?: number;
    /** within this distance of a waypoint it moves on to the next, m (default `stopDist` + 0.1) */
    waypointReach?: number;
    /** seconds a chosen passing side is kept (the plan: at least 1) */
    holdSide?: number;
    /** neighbours closer than this bend the path (m, surface to surface) */
    lookahead?: number;
    /** extra clearance kept from neighbours and obstacles (m) */
    clearance?: number;
    /** id of a leader whose bend is switched off while the target is within `exemptRadius` of it */
    follow?: string;
    /** see `follow` (m) */
    exemptRadius?: number;
    /** stall: under `stallDist` m in `stallWindow` s with a goal */
    stallDist?: number;
    /** see `stallDist` (s, default 2) */
    stallWindow?: number;
    /** side waypoint offset when a stall fires (m) */
    sideStep?: number;
    /** stalls on one goal before `unreachable` turns true */
    maxStalls?: number;
    /** a yield lasts at most this long (s), then the agent goes regardless */
    yieldTimeout?: number;
    /** after a timed out yield, no new yield for this long (s) */
    yieldCooldown?: number;
}
/** One steering step: the velocity to apply, the mode, a stall side waypoint if one was set, and why. */
export interface SteerOut {
    vx: number;
    vz: number;
    mode: "arrived" | "go" | "pass" | "yield";
    /** set on the step a stall inserted a side waypoint */
    sideWaypoint: {
        x: number;
        z: number;
    } | null;
    why: string;
}
/** Steering for one agent among others: a held passing side per neighbour, contact constraints, timed yields and a stall detector. */
export declare class Steerer {
    readonly id: string;
    readonly o: Required<Omit<SteerOptions, "follow" | "waypointReach">> & {
        follow?: string;
        waypointReach?: number;
    };
    private goal;
    private waypoints;
    private sides;
    private hist;
    private yieldUntil;
    private noYieldUntil;
    private yieldFrom;
    private sideWp;
    private goalStalls;
    stalls: number;
    constructor(id: string, o?: SteerOptions);
    /** A new goal: waypoints and the stall history reset (no stale completion). */
    setGoal(x: number, z: number): void;
    /**
     * Moves the goal without a reset, for a goal that moves (a spot beside a
     * walking agent): waypoints, the stall history and the stall count are
     * kept, so a stall on the way still fires. With no goal it sets one.
     */
    retarget(x: number, z: number): void;
    /**
     * A goal reached through waypoints, as `planPath` gives them: the last
     * point is the goal, the others are walked in order first. The stall
     * history resets as with `setGoal`.
     */
    setPath(points: readonly {
        x: number;
        z: number;
    }[]): void;
    /** Waypoints left before the goal (a stall side waypoint included). */
    get waypointsLeft(): number;
    clearGoal(): void;
    /** True once the current goal has stalled `maxStalls` times; a new goal resets it. */
    get unreachable(): boolean;
    get target(): {
        x: number;
        z: number;
    } | null;
    get hasGoal(): boolean;
    /** The held passing side for a neighbour: +1 right of the heading, -1 left, 0 none. */
    sideFor(other: string, now: number): number;
    /**
     * Contact and footprints as constraints on a unit heading: inside
     * `clearance` of a neighbour or a footprint the inward part of the
     * heading is removed and an outward push added; near a footprint a
     * tangent on the held side is added, so the agent slides round it.
     * Returns a unit heading, or zero when every way is blocked.
     */
    private constrain;
    update(now: number, self: AgentState, others: readonly AgentState[], obstacles?: readonly Footprint[], ignore?: ReadonlySet<string>): SteerOut;
}
