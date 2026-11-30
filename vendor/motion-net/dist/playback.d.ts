/**
 * A network prediction played back in time: the pose of the moment, sampled
 * between frames, with the root coming to rest past the predicted window.
 * Everything is in the network frame (left handed, x to the dog's right).
 */
export interface Prediction {
    frames: Float32Array;
    /** Host clock at the request. */
    t0: number;
    /** Request to arrival, s on the host clock. */
    latency: number;
    evalMs: number;
}
export declare const N: number;
/** Pose in the root frame of the moment it describes. */
export declare class Pose {
    pos: Float64Array<ArrayBuffer>;
    zax: Float64Array<ArrayBuffer>;
    yax: Float64Array<ArrayBuffer>;
    vel: Float64Array<ArrayBuffer>;
    contacts: Float64Array<ArrayBuffer>;
    /** Root velocity in the root frame, m/s, and yaw rate, rad/s (network sign). */
    vx: number;
    vz: number;
    w: number;
    copy(o: Pose): void;
}
export declare function sample(p: Prediction, tau: number, out: Pose): void;
