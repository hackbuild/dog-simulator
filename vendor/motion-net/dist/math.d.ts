/**
 * Small vector and rotation helpers of the gait host: half life decay,
 * three vectors, the shortest arc rotation and a quaternion from axes.
 */
export declare const decay: (dt: number, halflife: number) => number;
export declare const finite: (x: number) => number;
/** Rotation quaternion (x, y, z, w) from orthonormal columns X, Y, Z. */
export declare function quatFromAxes(X: number[], Y: number[], Z: number[], q: Float32Array, o: number): void;
export type V3 = [number, number, number];
export declare const sub: (a: V3, b: V3) => V3;
export declare const add: (a: V3, b: V3) => V3;
export declare const scale: (a: V3, s: number) => V3;
export declare const dot: (a: V3, b: V3) => number;
export declare const len: (a: V3) => number;
export declare const cross: (a: V3, b: V3) => V3;
export declare const norm: (a: V3) => V3;
/** Rotates v by the shortest arc that takes unit a to unit b. */
export declare function rotateArc(v: V3, a: V3, b: V3): V3;
