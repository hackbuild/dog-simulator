/**
 * The gait host's timing, smoothing, paw pinning and style thresholds, with
 * the measurements behind each default.
 */
/** Timing, smoothing, paw pinning and style thresholds of the host. */
export interface HostTuning {
    /** Seconds between prediction requests. */
    interval: number;
    /** Time of trajectory sample k is start + k step, seconds. */
    trajStart: number;
    trajStep: number;
    /** Time constant over which the root's own velocity gives way to the command along the trajectory, s. */
    trajBlend: number;
    /** Half life of the command smoothing, s. */
    commandHalflife: number;
    /** Half life of the seam offset when a new prediction lands, s. */
    seamHalflife: number;
    /** Contact on and off thresholds. */
    contactOn: number;
    contactOff: number;
    /** Largest distance a pinned paw may sit from the network's paw, m. */
    maxPin: number;
    /** Integral gain of the speed loop that leans the trajectory until the dog's speed meets the command, 1/s. */
    speedGain: number;
    /** Largest lean of the speed loop either way, m/s. */
    leanRange: number;
    /** Share of the network's planted paw drift the root takes over, 0 to 1. */
    plantFollow: number;
    /** Half life of the slow pull of the root toward its pinned paws, s; 0 turns it off. */
    plantHalflife: number;
    /** Half life of the low pass on the root's share of the paw drift, s. */
    followHalflife: number;
    /** Speeds (m/s) where auto style moves up from Idle, Walk, Trot. */
    walkAt: number;
    trotAt: number;
    canterAt: number;
}
/** The default host tuning; each value has its reason beside it in the source. */
export declare const DEFAULT_TUNING: HostTuning;
