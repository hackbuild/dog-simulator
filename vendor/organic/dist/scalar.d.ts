/** Uniform numbers in [0, 1). The family contract: injected, never Math.random. */
export type Rng = () => number;
/** FNV-1a over UTF-16 code units, equal to the Rust `hash_seed`. */
export declare function hashSeed(s: string): number;
/** Mulberry32, the same stream as the Rust `Mulberry32` and the wasm `SeededRng`. */
export declare function seededRng(seed: number | string): Rng;
/** Position `x`, velocity `v` and acceleration `a` of one scalar spring, changed in place by the spring calls. */
export interface SpringState {
    x: number;
    v: number;
    a: number;
}
/** A spring state at rest at `x` (default 0). */
export declare const springState: (x?: number) => SpringState;
/** The damping constant for a half life in seconds, the time the spring takes to cover half the distance to its goal. */
export declare const halflifeToDamping: (halflife: number) => number;
/** A rational approximation of `exp(-x)` for x of 0 or more, used when `exact` is false. */
export declare const fastNegexp: (x: number) => number;
/** Critically damped spring toward `goal`. `exact` false uses the fast exp. */
export declare function spring(s: SpringState, goal: number, halflife: number, dt: number, exact?: boolean): number;
/** Decays an offset toward zero, the inertialization core. */
export declare function decay(s: SpringState, halflife: number, dt: number, exact?: boolean): number;
/** Velocity eases toward `vGoal`; position integrates it exactly. Returns x. */
export declare function velocitySpring(s: SpringState, vGoal: number, halflife: number, dt: number, exact?: boolean): number;
/** Spring damper with a damping ratio (1 critical, below 1 overshoots). */
export declare function springDamper(s: SpringState, goal: number, vGoal: number, ratio: number, halflife: number, dt: number): number;
/** Minimum jerk profile on t in 0 to 1. */
export declare function minimumJerk(t: number): number;
/** Piecewise minimum jerk through [time, value] keys sorted by time. */
export declare function keyed(t: number, keys: readonly (readonly [number, number])[]): number;
declare function gauss(rng: Rng): number;
declare function gamma(k: number, theta: number, rng: Rng): number;
/** Samplers. Each takes the random source last and keeps no state. */
export declare const sample: {
    gauss: typeof gauss;
    /** Normal(mu, sigma) plus Exponential(tau): reaction times. Mean mu + tau. */
    exGaussian: (mu: number, sigma: number, tau: number, rng: Rng) => number;
    /** Power law step length with exponent mu in (1, 3], clipped to max. */
    truncatedPowerLaw: (min: number, mu: number, max: number, rng: Rng) => number;
    /** Von Mises angle around zero (Best and Fisher 1979). */
    vonMises: (kappa: number, rng: Rng) => number;
    /** Seconds to the next event of a Poisson process. */
    poissonGap: (rate: number, rng: Rng) => number;
    /** Whether a Poisson event lands in a step of dt seconds; exact for any dt. */
    eventInStep: (rate: number, dt: number, rng: Rng) => boolean;
    gamma: typeof gamma;
    logNormal: (median: number, sigma: number, rng: Rng) => number;
    /** Index drawn with probability proportional to its weight. */
    weightedIndex: (weights: readonly number[], rng: Rng) => number;
};
/** Ornstein Uhlenbeck noise with the exact discrete update. */
export declare class OU {
    tau: number;
    sigma: number;
    mu: number;
    private rng;
    x: number;
    constructor(tau: number, sigma: number, mu: number, rng: Rng);
    step(dt: number): number;
}
/** Summed OU octaves: an approximately 1/f drift with unit variance. */
export declare class Pink {
    x: number;
    private readonly octaves;
    constructor(tau0: number, octaves: number, rng: Rng);
    step(dt: number): number;
}
/** Game time, circadian drive and sleep pressure (two process model). */
export declare class BodyClock {
    minutes: number;
    rate: number;
    pressure: number;
    asleep: boolean;
    constructor(minutes: number, rate: number);
    tick(dt: number): void;
    hour(): number;
    day(): number;
    circadian(): number;
    sleepiness(): number;
}
export {};
