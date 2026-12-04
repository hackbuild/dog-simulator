/* @ts-self-types="./organic.d.ts" */

/**
 * Target approximation smoothing, many channels at a fixed step rate
 * (ported from bellows-voice, MIT).
 */
export class CascadeBank {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        CascadeBankFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_cascadebank_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    channels() {
        const ret = wasm.cascadebank_channels(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} channels
     * @param {number} step_rate_hz
     * @param {number} order
     */
    constructor(channels, step_rate_hz, order) {
        const ret = wasm.cascadebank_new(channels, step_rate_hz, order);
        this.__wbg_ptr = ret;
        CascadeBankFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    order() {
        const ret = wasm.cascadebank_order(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} i
     * @param {number} value
     */
    place(i, value) {
        wasm.cascadebank_place(this.__wbg_ptr, i, value);
    }
    /**
     * @param {number} i
     * @param {number} per_second
     */
    setRate(i, per_second) {
        wasm.cascadebank_setRate(this.__wbg_ptr, i, per_second);
    }
    /**
     * @param {number} i
     * @param {number} target
     */
    setTarget(i, target) {
        wasm.cascadebank_setTarget(this.__wbg_ptr, i, target);
    }
    /**
     * @param {Float64Array} targets
     */
    setTargets(targets) {
        const ptr0 = passArrayF64ToWasm0(targets, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.cascadebank_setTargets(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {number} i
     * @param {number} seconds
     */
    setTime(i, seconds) {
        wasm.cascadebank_setTime(this.__wbg_ptr, i, seconds);
    }
    /**
     * @param {number} i
     * @param {number} value
     */
    snap(i, value) {
        wasm.cascadebank_snap(this.__wbg_ptr, i, value);
    }
    /**
     * Steps `steps` times and writes the outputs into `out`.
     * @param {number} steps
     * @param {Float64Array} out
     */
    step(steps, out) {
        var ptr0 = passArrayF64ToWasm0(out, wasm.__wbindgen_malloc);
        var len0 = WASM_VECTOR_LEN;
        wasm.cascadebank_step(this.__wbg_ptr, steps, ptr0, len0, out);
    }
    /**
     * @param {number} i
     * @returns {number}
     */
    value(i) {
        const ret = wasm.cascadebank_value(this.__wbg_ptr, i);
        return ret;
    }
    /**
     * @param {number} i
     * @returns {number}
     */
    velocity(i) {
        const ret = wasm.cascadebank_velocity(this.__wbg_ptr, i);
        return ret;
    }
}
if (Symbol.dispose) CascadeBank.prototype[Symbol.dispose] = CascadeBank.prototype.free;

/**
 * Offset inertialization over flat rotation and position arrays.
 */
export class Inertializer {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        InertializerFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_inertializer_free(ptr, 0);
    }
    /**
     * @returns {boolean}
     */
    active() {
        const ret = wasm.inertializer_active(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * `rot` holds `x y z w` per rotation, `pos` `x y z` per position; both
     * are read and written in place.
     * @param {Float64Array} rot
     * @param {Float64Array} pos
     * @param {number} dt
     * @param {number} halflife
     */
    apply(rot, pos, dt, halflife) {
        var ptr0 = passArrayF64ToWasm0(rot, wasm.__wbindgen_malloc);
        var len0 = WASM_VECTOR_LEN;
        var ptr1 = passArrayF64ToWasm0(pos, wasm.__wbindgen_malloc);
        var len1 = WASM_VECTOR_LEN;
        wasm.inertializer_apply(this.__wbg_ptr, ptr0, len0, rot, ptr1, len1, pos, dt, halflife);
    }
    capture() {
        wasm.inertializer_capture(this.__wbg_ptr);
    }
    /**
     * @param {number} rotations
     * @param {number} positions
     */
    constructor(rotations, positions) {
        const ret = wasm.inertializer_new(rotations, positions);
        this.__wbg_ptr = ret;
        InertializerFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {boolean} fast
     */
    setFast(fast) {
        wasm.inertializer_setFast(this.__wbg_ptr, fast);
    }
}
if (Symbol.dispose) Inertializer.prototype[Symbol.dispose] = Inertializer.prototype.free;

/**
 * A bank of OU and pink channels sharing one seeded stream.
 */
export class NoiseBank {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        NoiseBankFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_noisebank_free(ptr, 0);
    }
    /**
     * Adds an OU channel; returns its index among OU channels.
     * @param {number} tau
     * @param {number} sigma
     * @param {number} mu
     * @returns {number}
     */
    addOu(tau, sigma, mu) {
        const ret = wasm.noisebank_addOu(this.__wbg_ptr, tau, sigma, mu);
        return ret >>> 0;
    }
    /**
     * Adds a pink channel; returns its index among pink channels.
     * @param {number} tau0
     * @param {number} octaves
     * @returns {number}
     */
    addPink(tau0, octaves) {
        const ret = wasm.noisebank_addPink(this.__wbg_ptr, tau0, octaves);
        return ret >>> 0;
    }
    /**
     * @param {number} seed
     */
    constructor(seed) {
        const ret = wasm.noisebank_new(seed);
        this.__wbg_ptr = ret;
        NoiseBankFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Steps every channel: OU channels first, then pink, into `out`.
     * @param {number} dt
     * @param {Float64Array} out
     */
    step(dt, out) {
        var ptr0 = passArrayF64ToWasm0(out, wasm.__wbindgen_malloc);
        var len0 = WASM_VECTOR_LEN;
        wasm.noisebank_step(this.__wbg_ptr, dt, ptr0, len0, out);
    }
    /**
     * @returns {number}
     */
    uniform() {
        const ret = wasm.noisebank_uniform(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) NoiseBank.prototype[Symbol.dispose] = NoiseBank.prototype.free;

/**
 * Seeded Mulberry32 stream with the samplers on it.
 */
export class SeededRng {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        SeededRngFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_seededrng_free(ptr, 0);
    }
    /**
     * @param {number} mu
     * @param {number} sigma
     * @param {number} tau
     * @returns {number}
     */
    exGaussian(mu, sigma, tau) {
        const ret = wasm.seededrng_exGaussian(this.__wbg_ptr, mu, sigma, tau);
        return ret;
    }
    /**
     * @param {Float64Array} out
     */
    fill(out) {
        var ptr0 = passArrayF64ToWasm0(out, wasm.__wbindgen_malloc);
        var len0 = WASM_VECTOR_LEN;
        wasm.seededrng_fill(this.__wbg_ptr, ptr0, len0, out);
    }
    /**
     * @param {number} k
     * @param {number} theta
     * @returns {number}
     */
    gamma(k, theta) {
        const ret = wasm.seededrng_gamma(this.__wbg_ptr, k, theta);
        return ret;
    }
    /**
     * @returns {number}
     */
    gauss() {
        const ret = wasm.seededrng_gauss(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} median
     * @param {number} sigma
     * @returns {number}
     */
    logNormal(median, sigma) {
        const ret = wasm.seededrng_logNormal(this.__wbg_ptr, median, sigma);
        return ret;
    }
    /**
     * @param {number} seed
     */
    constructor(seed) {
        const ret = wasm.seededrng_new(seed);
        this.__wbg_ptr = ret;
        SeededRngFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    next() {
        const ret = wasm.seededrng_next(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} rate
     * @returns {number}
     */
    poissonGap(rate) {
        const ret = wasm.seededrng_poissonGap(this.__wbg_ptr, rate);
        return ret;
    }
    /**
     * @param {number} min
     * @param {number} mu
     * @param {number} max
     * @returns {number}
     */
    truncatedPowerLaw(min, mu, max) {
        const ret = wasm.seededrng_truncatedPowerLaw(this.__wbg_ptr, min, mu, max);
        return ret;
    }
    /**
     * @param {number} kappa
     * @returns {number}
     */
    vonMises(kappa) {
        const ret = wasm.seededrng_vonMises(this.__wbg_ptr, kappa);
        return ret;
    }
}
if (Symbol.dispose) SeededRng.prototype[Symbol.dispose] = SeededRng.prototype.free;

/**
 * Many scalar springs stepped in one call.
 */
export class SpringBank {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        SpringBankFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_springbank_free(ptr, 0);
    }
    /**
     * @returns {boolean}
     */
    isEmpty() {
        const ret = wasm.springbank_isEmpty(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    len() {
        const ret = wasm.springbank_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} n
     */
    constructor(n) {
        const ret = wasm.springbank_new(n);
        this.__wbg_ptr = ret;
        SpringBankFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {Float64Array}
     */
    positions() {
        const ret = wasm.springbank_positions(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {Float64Array} x
     */
    setPositions(x) {
        const ptr0 = passArrayF64ToWasm0(x, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.springbank_setPositions(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {Float64Array} goals
     * @param {Float64Array} halflives
     * @param {number} dt
     * @param {boolean} fast
     * @param {Float64Array} out
     */
    stepEach(goals, halflives, dt, fast, out) {
        const ptr0 = passArrayF64ToWasm0(goals, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(halflives, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        var ptr2 = passArrayF64ToWasm0(out, wasm.__wbindgen_malloc);
        var len2 = WASM_VECTOR_LEN;
        wasm.springbank_stepEach(this.__wbg_ptr, ptr0, len0, ptr1, len1, dt, fast, ptr2, len2, out);
    }
    /**
     * Steps every spring toward `goals` and writes the positions into `out`.
     * @param {Float64Array} goals
     * @param {number} halflife
     * @param {number} dt
     * @param {boolean} fast
     * @param {Float64Array} out
     */
    step(goals, halflife, dt, fast, out) {
        const ptr0 = passArrayF64ToWasm0(goals, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        var ptr1 = passArrayF64ToWasm0(out, wasm.__wbindgen_malloc);
        var len1 = WASM_VECTOR_LEN;
        wasm.springbank_step(this.__wbg_ptr, ptr0, len0, halflife, dt, fast, ptr1, len1, out);
    }
    /**
     * @returns {Float64Array}
     */
    velocities() {
        const ret = wasm.springbank_velocities(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
}
if (Symbol.dispose) SpringBank.prototype[Symbol.dispose] = SpringBank.prototype.free;

/**
 * @param {number} seed
 * @returns {Float64Array}
 */
export function goldenTrace(seed) {
    const ret = wasm.goldenTrace(seed);
    var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
    return v1;
}

/**
 * @param {string} s
 * @returns {number}
 */
export function hashSeed(s) {
    const ptr0 = passStringToWasm0(s, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.hashSeed(ptr0, len0);
    return ret >>> 0;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_copy_to_typed_array_88899a52af046901: function(arg0, arg1, arg2) {
            new Uint8Array(arg2.buffer, arg2.byteOffset, arg2.byteLength).set(getArrayU8FromWasm0(arg0, arg1));
        },
        __wbg___wbindgen_throw_41e9ee4f547fc59a: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            const offset = table.grow(4);
            table.set(0, undefined);
            table.set(offset + 0, undefined);
            table.set(offset + 1, null);
            table.set(offset + 2, true);
            table.set(offset + 3, false);
        },
    };
    return {
        __proto__: null,
        "./organic_bg.js": import0,
    };
}

const CascadeBankFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_cascadebank_free(ptr, 1));
const InertializerFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_inertializer_free(ptr, 1));
const NoiseBankFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_noisebank_free(ptr, 1));
const SeededRngFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_seededrng_free(ptr, 1));
const SpringBankFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_springbank_free(ptr, 1));

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    return decodeText(ptr >>> 0, len);
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passArrayF64ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 8, 8) >>> 0;
    getFloat64ArrayMemory0().set(arg, ptr / 8);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(ptr, len) {
    numBytesDecoded += len;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
        cachedTextDecoder.decode();
        numBytesDecoded = len;
    }
    return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedFloat64ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;


    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('organic_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
