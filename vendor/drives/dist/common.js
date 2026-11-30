/**
 * Pieces the drives share: the injected random stream (Mulberry32, the same
 * as the Rust one), the seed it hands to wasm, the package name for load
 * checks, and an option reader.
 */
/** Mulberry32, the same stream as the Rust `Mulberry32`. */
export function seededRng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a) >>> 0;
        t = ((t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t) >>> 0;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** A 32 bit seed for a wasm stream, drawn from an injected `Rng`. */
export const seedFrom = (rng) => Math.floor(rng() * 4294967296) >>> 0;
export const PKG = "@hackbuild/drives";
export const opt = (v) => (v === undefined ? Number.NaN : typeof v === "boolean" ? (v ? 1 : 0) : v);
