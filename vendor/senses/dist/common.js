/**
 * Small pieces the senses share: the package name for load checks, a point,
 * and an option reader.
 */
export const PKG = "@hackbuild/senses";
export const opt = (v) => (v === undefined ? Number.NaN : v);
