/**
 * A quadruped gait host: turns a speed and turn command into network
 * inputs, plays the predictions back in time, integrates root motion, pins
 * planted paws, and fills the gait package's motor state.
 *
 * Frames. The network works in a left handed frame (x to the dog's right,
 * y up, z forward, a positive yaw turning right). The host's public frame
 * is the family one: right handed, +Z forward, +X to the dog's left, a
 * positive yaw turning left, as in @hackbuild/gait. Everything inside this
 * file is in the network frame; `out` mirrors x and negates yaw at the
 * boundary, and bone axes are mirrored the same way. The contract, tuning,
 * playback and math live beside it.
 */
import { type StyleLabel } from "./layout.js";
import type { Capabilities, HostCommand, LocomotionBackend, MotorState, Predicts, RootMotion } from "./contract.js";
import { type HostTuning } from "./tuning.js";
import { type V3 } from "./math.js";
/** The state of one paw: contact, pin and phase. */
export interface PawState {
    /** Raw contact value of the network, sampled now. */
    contact: number;
    stance: boolean;
    /** Pinned world position in the host frame while in stance. */
    pin: V3 | null;
    /** Phase since touchdown over the last stride period, 0 to 1. */
    phase: number;
}
/** Drives the quadruped network and fills the gait motor state. */
export declare class QuadrupedHost implements LocomotionBackend {
    private readonly predictor;
    private readonly styles;
    readonly capabilities: Capabilities;
    readonly tuning: HostTuning;
    /** Root in the host frame: position on the ground and yaw (positive left). */
    root: {
        x: number;
        z: number;
        yaw: number;
    };
    /** Root velocity in the host frame, m/s, and turn rate, rad/s. */
    rootVelocity: {
        x: number;
        z: number;
        turnRate: number;
    };
    /** World bone positions, host frame, x y z per bone. */
    readonly positions: Float32Array<ArrayBuffer>;
    /** World bone rotations, host frame, x y z w per bone. */
    readonly rotations: Float32Array<ArrayBuffer>;
    readonly paws: PawState[];
    style: StyleLabel;
    /** Request to arrival of the last prediction, wall clock ms (measured). */
    latencyMs: number;
    /** Request to first use of the last prediction, ms on the host clock: what playback skips (measured). */
    lagMs: number;
    /** Evaluation time of the last prediction where it ran, ms (measured). */
    evalMs: number;
    /** Seconds since the playing prediction was requested; past 0.5 the dog holds. */
    predictionAge: number;
    /** Horizontal travel of each stance paw this frame, m, after pinning and before. */
    footSlide: number[];
    rawFootSlide: number[];
    /** Distance from each pinned paw to where the network puts it, m; 0 when free. */
    pinGap: number[];
    /** Predictions received and requests sent. */
    received: number;
    requested: number;
    private t;
    private yaw;
    private px;
    private pz;
    private cmdV;
    private cmdW;
    /** Speed added to the trajectory by the speed loop, m/s. */
    private lean;
    /** Ground speed of the root, smoothed over 0.1 s, m/s. */
    private speedNow;
    /** Turn rate of the root, smoothed over 0.1 s, rad/s (network sign). */
    private turnNow;
    private turnLean;
    /** Pinned paw positions, network frame world. */
    private readonly pins;
    /** The network's paw ends last frame, network frame world x z. */
    private readonly follow;
    /** Last knee bend direction per leg, root frame. */
    private readonly bend;
    private readonly prevRaw;
    private active;
    private pending;
    private lastRequest;
    private readonly pose;
    private readonly fresh;
    private readonly seam;
    private seamOn;
    private readonly input;
    private readonly lastSite;
    private readonly lastRawSite;
    private readonly release;
    private readonly touch;
    private lastCmd;
    constructor(predictor: Predicts, styles: Record<StyleLabel, ArrayLike<number>>, tuning?: Partial<HostTuning>);
    /** Places the dog, host frame, and forgets any motion. */
    reset(x: number, z: number, yaw: number): void;
    update(dtIn: number, cmd: HostCommand): RootMotion;
    motorState(): MotorState;
    /** Smooths the command into a network frame world velocity and yaw rate, and picks the style. */
    private steer;
    private toLocal;
    private schedule;
    private land;
    /** Current pose and velocities, the trajectory and the style pose, in the current root frame. */
    private buildInput;
    /** World transforms, pins, phases and slide readouts from the current pose. */
    private output;
    /** Moves the paw end to `target` (root frame) and bends the knee to keep both limb lengths. */
    private pinLeg;
    /** The last command passed to update. */
    get command(): HostCommand;
}
