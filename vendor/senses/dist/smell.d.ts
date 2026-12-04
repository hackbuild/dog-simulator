/**
 * Smell: an odour field of sources that spread and fade, and a sniffer that
 * samples it and follows the gradient.
 */
import { type Rng } from "./scalar.js";
import * as w from "./wasm/senses.js";
/** Options of {@link OdourField}; only `rng` is required. */
export interface OdourOptions {
    /** the random source; seededRng(n) gives the same run every time */
    rng: Rng;
    /** side of the square world in metres, centred on the origin (default 34) */
    size?: number;
    /** trail cells per side (default 64) */
    cells?: number;
    /** most puffs alive at once; the oldest go first (default 600) */
    maxPuffs?: number;
    /** seconds a puff lives (default 14) */
    puffLife?: number;
    /** puffs past this half extent are dropped, metres (default 17) */
    bounds?: number;
    /** puffs per second per source at strength 1 (default 5) */
    puffRate?: number;
    /** wind speed, m/s (default 0.7) */
    wind?: number;
    /** how much the wind swings, 0 steady to 1 (default 0.35) */
    meander?: number;
    /** mean wind heading, rad from +x (default 0.4) */
    windHeading?: number;
}
/** One odour source for a step of {@link OdourField}. */
export interface OdourSource {
    /** a small integer per source */
    id: number;
    x: number;
    z: number;
    strength: number;
}
/** Puff plume in a meandering wind plus a ground trail grid. */
export declare class OdourField {
    readonly inner: w.OdourField;
    private buf;
    constructor(o: OdourOptions);
    setWind(speed: number, meander: number): void;
    setPuffRate(rate: number): void;
    private pack;
    step(dt: number, sources: OdourSource[]): void;
    /**
     * `step` drawing from `rng`, a stream the host shares with its other systems, in the order the wind's
     * noise, then per new puff its two offsets and its two starting noises, then per puff from the last
     * its two noise steps. A throw from `rng` leaves the field as it was.
     */
    stepWith(rng: Rng, dt: number, sources: OdourSource[]): void;
    clearPuffs(): void;
    concentration(x: number, z: number): number;
    puffConcentration(x: number, z: number): number;
    groundConcentration(x: number, z: number): number;
    deposit(x: number, z: number, amount: number, now: number): void;
    /** Fades the trail by `elapsed / halflife` halvings. */
    decayTrail(elapsed: number, halflife: number): void;
    /** Starts the wind's noise again from `rng` (one Gaussian, two draws), for a host that made its wind on its own stream. */
    startWindWith(rng: Rng): void;
    /** Multiplies the whole trail by `k`, for a host that works out its own decay factor. */
    scaleTrail(k: number): void;
    trailDirection(x: number, z: number, prev?: {
        x: number;
        z: number;
    }): {
        x: number;
        z: number;
    } | null;
    /** x, z, age, mass per puff */
    puffs(): Float64Array;
    get puffCount(): number;
    /** The wind's heading in radians, meandering about `windHeading`; kept when the wind speed is 0. */
    get windAngle(): number;
    wind(): {
        x: number;
        z: number;
    };
    trail(): Float32Array;
    free(): void;
}
/** Two nostril sniffing in bouts (Craven 2010; Thesen 1993: 6 Hz while tracking). */
export declare class Sniffer {
    readonly inner: w.Sniffer;
    constructor(o: {
        rng: Rng;
        sniffHz?: number;
        boutHz?: number;
    });
    /** Returns true when a sniff was taken. `side` is the offset to the left nostril. */
    tick(field: OdourField, dt: number, now: number, active: boolean, nose: {
        x: number;
        z: number;
    }, side: {
        x: number;
        z: number;
    }): boolean;
    /**
     * The sniff clock alone on `rng` (a bout's length, then the gap to the next bout): true when a sniff is
     * due, and the caller samples both nostrils and calls `take`. A throw from `rng` leaves the clock as it was.
     */
    clockWith(rng: Rng, dt: number, active: boolean): boolean;
    /** One sniff's nostril readings; true on a whiff (above 0.03 and 1.4 times the running mean). */
    take(now: number, left: number, right: number): boolean;
    /** Sets the sniff rate and the bout rate, in Hz. */
    setRates(sniffHz: number, boutHz: number): void;
    whiff(now: number, window?: number): boolean;
    /** The last sniff's readings, the running mean, the last whiff's time, and the seconds left in the bout (0 between bouts). */
    state(): {
        left: number;
        right: number;
        conc: number;
        mean: number;
        whiffT: number;
        inBout: number;
    };
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
