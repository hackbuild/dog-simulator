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
    /** false: never ignores a cue, the latency stays (default true) */
    refusals?: boolean;
}
/** The settings `CueLearner.configure` replaces: the options without the stream and the action list. */
export type LearnerConfig = Omit<LearnerOptions<string>, "rng" | "actions">;
/** What a reward credited: the cue (null for an offered trick), the act, its value after and before, the eligibility weight and the act's age in seconds. */
export interface LearnerCredit<A extends string> {
    cue: string | null;
    action: A;
    value: number;
    credit: number;
    before: number;
    age: number;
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
    /** Replaces the settings; cues, weights and the trace stay. Settings left out go back to their defaults. */
    configure(o: LearnerConfig): void;
    private flags;
    respond(cue: string, now: number, o?: {
        distraction?: number;
        trainability?: number;
        watched?: boolean;
        offerable?: A[];
    }): CueResponse<A>;
    /** Adds a cue when new, drawing its starting weights from `rng`, a stream the host shares with its other systems. */
    ensureWith(rng: Rng, cue: string): void;
    /**
     * `respond` drawing from `rng`, in the order a new cue's weights, the refusal, one draw per action,
     * the offer coin and the offer, then the latency. If `rng` throws, the learner is left as it was.
     */
    respondWith(rng: Rng, cue: string, now: number, o?: {
        distraction?: number;
        trainability?: number;
        watched?: boolean;
        offerable?: A[];
    }): CueResponse<A>;
    /** An act sampled from the offer history among `offerable` (default all), drawing from `rng`; null when none is allowed. */
    sampleOfferWith(rng: Rng, offerable?: readonly A[]): A | null;
    private decode;
    markDone(action: A, now: number): void;
    offerTrick(action: A, now: number): void;
    reward(r: number, now: number, trainability?: number): LearnerCredit<A> | null;
    decay(dt: number): void;
    value(cue: string, action: A): number;
    /** Sets a prior: excitation `w` for a cue and action. */
    prior(cue: string, action: A, wgt: number): void;
    setOffer(action: A, v: number): void;
    /** Every cue's weights, inhibition and associability and every offer, read in one call. */
    toJSON(): LearnerState<A>;
    load(s: LearnerState<A>): void;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
