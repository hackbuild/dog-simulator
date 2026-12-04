import { assertReady } from "./load.js";
import { Inertializer } from "./wasm/organic.js";
/**
 * Call `capture()` at a transition, then `apply(dt, halflife)` every frame
 * after the new pose has been written to the bones.
 */
export class PoseInertializer {
    bones;
    positions;
    core;
    rot;
    pos;
    constructor(bones, opts = {}) {
        assertReady("@hackbuild/organic");
        this.bones = bones.filter((b) => !!b);
        this.positions = opts.positions ?? [];
        this.core = new Inertializer(this.bones.length, this.positions.length);
        if (opts.fast)
            this.core.setFast(true);
        this.rot = new Float64Array(this.bones.length * 4);
        this.pos = new Float64Array(this.positions.length * 3);
    }
    capture() {
        this.core.capture();
    }
    get active() {
        return this.core.active();
    }
    apply(dt, halflife) {
        const { rot, pos } = this;
        this.bones.forEach((b, i) => {
            const q = b.quaternion;
            rot[i * 4] = q.x;
            rot[i * 4 + 1] = q.y;
            rot[i * 4 + 2] = q.z;
            rot[i * 4 + 3] = q.w;
        });
        this.positions.forEach((o, i) => {
            pos[i * 3] = o.position.x;
            pos[i * 3 + 1] = o.position.y;
            pos[i * 3 + 2] = o.position.z;
        });
        this.core.apply(rot, pos, dt, halflife);
        this.bones.forEach((b, i) => b.quaternion.set(rot[i * 4], rot[i * 4 + 1], rot[i * 4 + 2], rot[i * 4 + 3]));
        this.positions.forEach((o, i) => o.position.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
    }
    dispose() {
        this.core.free();
    }
}
