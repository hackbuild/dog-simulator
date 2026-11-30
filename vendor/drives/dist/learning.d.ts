/**
 * Cue learning: a cue to action value table updated by reward through an
 * eligibility trace, with offers of actions the learner has not tried.
 */
import * as w from "./wasm/drives.js";
import { type Rng } from "./common.js";
/** What a `CueLearner` did on a cue: ignored it, did nothing it knows, or did an act (offered or cued) after a latency. */
export type CueResponse<A extends string> = {
    kind: "ignored";
    latency: number;
} | {
    kind: "none";
    latency: number;
} | {
    kind: "act";
    action: A;
    offered: boolean;
    latency: number;
};
/** Options of a `CueLearner`: the injected rng, the action names, learning rates and the non compliance settings. */
export interface LearnerOptions<A extends string> {
    /** the random source; seededRng(n) gives the same run every time */
    rng: Rng;
    /** the acts a cue can call */
    actions: readonly A[];
    /** learning rate (default 0.35) */
    alpha?: number;
    /** associability rate: how fast attention to a cue follows its surprise (default 0.3) */
    theta?: number;
    /** eligibility trace time constant: how long after a cue a reward still credits it, seconds (default 1.2) */
    traceSeconds?: number;
    /** inhibition decay per minute (default 0.06) */
    inhibitionDecay?: number;
    /** how fast rewarded acts get offered unasked (default 0.5) */
    offerRate?: number;
    /** base non compliance (default 0.25) */
    ignore?: number;
    /** latency from cue to act: ex-Gaussian mean, seconds (default 0.45) */
    cueMu?: number;
    /** the latency's tail, seconds (default 0.45) */
    cueTau?: number;
    /** false removes non compliance and latency (the canned path) */
    noise?: boolean;
}
/** The versioned learner state that `CueLearner.toJSON` writes and `CueLearner.load` reads. */
export interface LearnerState<A extends string> {
    ver: 1;
    cues: Record<string, {
        w: Record<A, number>;
        n: Record<A, number>;
        associability: number;
    }>;
    offer: Record<A, number>;
}
/** Cue learning with associability, eligibility traces and decaying inhibition. */
export declare class CueLearner<A extends string> {
    readonly inner: w.CueLearner;
    readonly actions: readonly A[];
    private index;
    constructor(o: LearnerOptions<A>);
    private need;
    respond(cue: string, now: number, o?: {
        distraction?: number;
        trainability?: number;
        watched?: boolean;
        offerable?: A[];
    }): CueResponse<A>;
    markDone(action: A, now: number): void;
    offerTrick(action: A, now: number): void;
    reward(r: number, now: number, trainability?: number): {
        cue: string | null;
        action: A;
        value: number;
        credit: number;
    } | null;
    decay(dt: number): void;
    value(cue: string, action: A): number;
    /** Sets a prior: excitation `w` for a cue and action. */
    prior(cue: string, action: A, wgt: number): void;
    setOffer(action: A, v: number): void;
    toJSON(): LearnerState<A>;
    load(s: LearnerState<A>): void;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
