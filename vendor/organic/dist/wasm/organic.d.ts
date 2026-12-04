/* tslint:disable */
/* eslint-disable */

/**
 * Target approximation smoothing, many channels at a fixed step rate
 * (ported from bellows-voice, MIT).
 */
export class CascadeBank {
    free(): void;
    [Symbol.dispose](): void;
    channels(): number;
    constructor(channels: number, step_rate_hz: number, order: number);
    order(): number;
    place(i: number, value: number): void;
    setRate(i: number, per_second: number): void;
    setTarget(i: number, target: number): void;
    setTargets(targets: Float64Array): void;
    setTime(i: number, seconds: number): void;
    snap(i: number, value: number): void;
    /**
     * Steps `steps` times and writes the outputs into `out`.
     */
    step(steps: number, out: Float64Array): void;
    value(i: number): number;
    velocity(i: number): number;
}

/**
 * Offset inertialization over flat rotation and position arrays.
 */
export class Inertializer {
    free(): void;
    [Symbol.dispose](): void;
    active(): boolean;
    /**
     * `rot` holds `x y z w` per rotation, `pos` `x y z` per position; both
     * are read and written in place.
     */
    apply(rot: Float64Array, pos: Float64Array, dt: number, halflife: number): void;
    capture(): void;
    constructor(rotations: number, positions: number);
    setFast(fast: boolean): void;
}

/**
 * A bank of OU and pink channels sharing one seeded stream.
 */
export class NoiseBank {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Adds an OU channel; returns its index among OU channels.
     */
    addOu(tau: number, sigma: number, mu: number): number;
    /**
     * Adds a pink channel; returns its index among pink channels.
     */
    addPink(tau0: number, octaves: number): number;
    constructor(seed: number);
    /**
     * Steps every channel: OU channels first, then pink, into `out`.
     */
    step(dt: number, out: Float64Array): void;
    uniform(): number;
}

/**
 * Seeded Mulberry32 stream with the samplers on it.
 */
export class SeededRng {
    free(): void;
    [Symbol.dispose](): void;
    exGaussian(mu: number, sigma: number, tau: number): number;
    fill(out: Float64Array): void;
    gamma(k: number, theta: number): number;
    gauss(): number;
    logNormal(median: number, sigma: number): number;
    constructor(seed: number);
    next(): number;
    poissonGap(rate: number): number;
    truncatedPowerLaw(min: number, mu: number, max: number): number;
    vonMises(kappa: number): number;
}

/**
 * Many scalar springs stepped in one call.
 */
export class SpringBank {
    free(): void;
    [Symbol.dispose](): void;
    isEmpty(): boolean;
    len(): number;
    constructor(n: number);
    positions(): Float64Array;
    setPositions(x: Float64Array): void;
    stepEach(goals: Float64Array, halflives: Float64Array, dt: number, fast: boolean, out: Float64Array): void;
    /**
     * Steps every spring toward `goals` and writes the positions into `out`.
     */
    step(goals: Float64Array, halflife: number, dt: number, fast: boolean, out: Float64Array): void;
    velocities(): Float64Array;
}

export function goldenTrace(seed: number): Float64Array;

export function hashSeed(s: string): number;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_cascadebank_free: (a: number, b: number) => void;
    readonly __wbg_inertializer_free: (a: number, b: number) => void;
    readonly __wbg_noisebank_free: (a: number, b: number) => void;
    readonly __wbg_seededrng_free: (a: number, b: number) => void;
    readonly __wbg_springbank_free: (a: number, b: number) => void;
    readonly cascadebank_channels: (a: number) => number;
    readonly cascadebank_new: (a: number, b: number, c: number) => number;
    readonly cascadebank_order: (a: number) => number;
    readonly cascadebank_place: (a: number, b: number, c: number) => void;
    readonly cascadebank_setRate: (a: number, b: number, c: number) => void;
    readonly cascadebank_setTarget: (a: number, b: number, c: number) => void;
    readonly cascadebank_setTargets: (a: number, b: number, c: number) => void;
    readonly cascadebank_setTime: (a: number, b: number, c: number) => void;
    readonly cascadebank_snap: (a: number, b: number, c: number) => void;
    readonly cascadebank_step: (a: number, b: number, c: number, d: number, e: any) => void;
    readonly cascadebank_value: (a: number, b: number) => number;
    readonly cascadebank_velocity: (a: number, b: number) => number;
    readonly goldenTrace: (a: number) => [number, number];
    readonly hashSeed: (a: number, b: number) => number;
    readonly inertializer_active: (a: number) => number;
    readonly inertializer_apply: (a: number, b: number, c: number, d: any, e: number, f: number, g: any, h: number, i: number) => void;
    readonly inertializer_capture: (a: number) => void;
    readonly inertializer_new: (a: number, b: number) => number;
    readonly inertializer_setFast: (a: number, b: number) => void;
    readonly noisebank_addOu: (a: number, b: number, c: number, d: number) => number;
    readonly noisebank_addPink: (a: number, b: number, c: number) => number;
    readonly noisebank_new: (a: number) => number;
    readonly noisebank_step: (a: number, b: number, c: number, d: number, e: any) => void;
    readonly noisebank_uniform: (a: number) => number;
    readonly seededrng_exGaussian: (a: number, b: number, c: number, d: number) => number;
    readonly seededrng_fill: (a: number, b: number, c: number, d: any) => void;
    readonly seededrng_gamma: (a: number, b: number, c: number) => number;
    readonly seededrng_gauss: (a: number) => number;
    readonly seededrng_logNormal: (a: number, b: number, c: number) => number;
    readonly seededrng_new: (a: number) => number;
    readonly seededrng_next: (a: number) => number;
    readonly seededrng_poissonGap: (a: number, b: number) => number;
    readonly seededrng_truncatedPowerLaw: (a: number, b: number, c: number, d: number) => number;
    readonly seededrng_vonMises: (a: number, b: number) => number;
    readonly springbank_isEmpty: (a: number) => number;
    readonly springbank_len: (a: number) => number;
    readonly springbank_new: (a: number) => number;
    readonly springbank_positions: (a: number) => [number, number];
    readonly springbank_setPositions: (a: number, b: number, c: number) => void;
    readonly springbank_step: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: any) => void;
    readonly springbank_stepEach: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: any) => void;
    readonly springbank_velocities: (a: number) => [number, number];
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
