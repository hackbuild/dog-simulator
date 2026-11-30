/**
 * Pieces the drives share: the injected random stream (Mulberry32, the same
 * as the Rust one), the seed it hands to wasm, the package name for load
 * checks, and an option reader.
 */
/** Uniform numbers in [0, 1). The family contract: injected, never Math.random. */
export type Rng = () => number;
/** Mulberry32, the same stream as the Rust `Mulberry32`. */
export declare function seededRng(seed: number): Rng;
/** A 32 bit seed for a wasm stream, drawn from an injected `Rng`. */
export declare const seedFrom: (rng: Rng) => number;
export declare const PKG = "@hackbuild/drives";
export declare const opt: (v: number | boolean | undefined) => number;
