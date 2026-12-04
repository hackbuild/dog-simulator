/**
 * Behaviour choice: options scored from the drives, sampled among the best
 * with a reason kept for each decision, and goal boosts that favour one.
 */
import * as w from "./wasm/drives.js";
import { type Rng } from "./common.js";
/** Why a decision went the way it did: held the current act, took the top score, sampled, switched reactively, forced, argmax, or a pending switch fired. */
export type Reason = "hold" | "top" | "sampled" | "reactive" | "forced" | "argmax" | "fired";
/** One option with its utility, for callers that keep options as a list. */
export interface Option<B extends string = string> {
    id: B;
    utility: number;
    /** cannot wait for the dwell: switches after a short latency */
    reactive?: boolean;
}
/** The result of one `Chooser.update`: the current act, any pending switch, the reason and a why sentence. */
export interface Decision<B extends string = string> {
    current: B;
    switched: boolean;
    pending: {
        id: B;
        at: number;
        latency: number;
    } | null;
    reason: Reason;
    /** the option the reason is about */
    id: B;
    utility: number;
    best: B;
    bestUtility: number;
    /** sampling probability of `id` when a sample was drawn, else NaN */
    probability: number;
    why: string;
    /** every option's utility at this update, for logging */
    utilities: Record<B, number>;
}
/** Options of a `Chooser`: the injected rng, the option names, and the softmax, commitment and latency settings. */
export interface ChooserOptions<B extends string> {
    /** the random source; seededRng(n) gives the same run every time */
    rng: Rng;
    /** the acts it chooses between */
    options: readonly B[];
    /** the act it starts in (default the first) */
    start?: B;
    /** softmax temperature (default 0.06) */
    temperature?: number;
    /** bonus on the current act while not done (default 0.12) */
    commitment?: number;
    /** how long an act is held before it looks again: ex-Gaussian mean, seconds (default 5) */
    dwellMu?: number;
    /** the dwell's long tail, seconds (default 7) */
    dwellTau?: number;
    /** reaction latency to a better option: ex-Gaussian mean, seconds (default 0.3) */
    reactMu?: number;
    /** the latency's tail, seconds (default 0.3) */
    reactTau?: number;
    /** a reactive switch needs a score this much above the current act's (default 0.05) */
    reactMargin?: number;
    /** false gives argmax with hysteresis (the canned path) */
    sample?: boolean;
    /** false removes latencies and draws a fixed dwell (the canned path) */
    noise?: boolean;
    /** a factor on the latency mean, for a personality's reactivity (default 1) */
    reactScale?: number;
}
/** The settings `Chooser.configure` replaces: the options without the stream and the option list. */
export type ChooserConfig = Omit<ChooserOptions<string>, "rng" | "options" | "start">;
/** Softmax with commitment and reactive latencies; every decision has a why. */
export declare class Chooser<B extends string> {
    readonly inner: w.Chooser;
    readonly options: readonly B[];
    private index;
    private u;
    private r;
    constructor(o: ChooserOptions<B>);
    get current(): B;
    /** The executor reports the current act finished. */
    markDone(): void;
    get done(): boolean;
    /** Switches now (a cue, a command); the done flag resets and a new dwell is drawn. */
    set(id: B, now: number): void;
    private need;
    /** Replaces the settings; the stream, options and state stay. Settings left out go back to their defaults. */
    configure(o: ChooserConfig): void;
    /** Switches now drawing the dwell from `rng`, a stream the host shares with its other systems. */
    setWith(rng: Rng, id: B, now: number): void;
    /** Drops a pending switch; the current act holds. */
    cancel(): void;
    private load;
    /** One update. Options missing from `utilities` score 0. */
    update(now: number, utilities: Partial<Record<B, number>>, reactive?: Iterable<B>, forced?: B): Decision<B>;
    /**
     * `update` drawing from `rng` instead of the chooser's own stream, in the
     * order the sample, the dwell, then the latency. If `rng` throws, the
     * chooser is left as it was and the error is rethrown.
     */
    updateWith(rng: Rng, now: number, utilities: Partial<Record<B, number>>, reactive?: Iterable<B>, forced?: B): Decision<B>;
    private decode;
    /** When the chooser samples again; setting it moves the next look. */
    get dwellUntil(): number;
    set dwellUntil(t: number);
    setTemperature(t: number, commitment: number): void;
    /** Frees the wasm memory now, before the garbage collector would; the object is unusable after. */
    free(): void;
}
/**
 * A goal set by a slow deliberation (a language model, a planner): adds a
 * bonus to one option's utility until it expires. Model agnostic.
 */
export declare class GoalBoost<B extends string> {
    readonly bonus: number;
    private goal;
    constructor(bonus?: number);
    set(id: B, now: number, seconds: number, why: string): void;
    /** The goal in force at `now` (its act, when it expires, why), or null once it expired. */
    current(now: number): {
        id: B;
        until: number;
        why: string;
    } | null;
    apply(now: number, u: Partial<Record<B, number>>): Partial<Record<B, number>>;
}
