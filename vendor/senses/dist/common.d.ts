/**
 * Small pieces the senses share: the package name for load checks, a point,
 * and an option reader.
 */
export declare const PKG = "@hackbuild/senses";
/** A point or velocity in metres, y up. */
export type Vec3 = {
    x: number;
    y: number;
    z: number;
};
export declare const opt: (v: number | undefined) => number;
