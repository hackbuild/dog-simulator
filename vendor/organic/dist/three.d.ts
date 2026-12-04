import type { Bone, Object3D } from "three";
/** Options of `PoseInertializer`. */
export interface PoseInertializerOptions {
    /** Objects whose `position` is inertialized too, such as the hips or root. */
    positions?: Object3D[];
    /** Use the fast exp approximation. Default false. */
    fast?: boolean;
}
/**
 * Call `capture()` at a transition, then `apply(dt, halflife)` every frame
 * after the new pose has been written to the bones.
 */
export declare class PoseInertializer {
    private readonly bones;
    private readonly positions;
    private readonly core;
    private readonly rot;
    private readonly pos;
    constructor(bones: (Bone | Object3D | null | undefined)[], opts?: PoseInertializerOptions);
    capture(): void;
    get active(): boolean;
    apply(dt: number, halflife: number): void;
    dispose(): void;
}
