/**
 * The engine that evaluates the network. `engineMain` drives the crate's
 * plain C ABI (`mn_*`) over linear memory and talks to its owner through a
 * port. The same function runs in a blob worker or in the page (see
 * predictor.ts). The worker source is `engineMain` turned back into text,
 * so the function reads nothing from this module's scope.
 *
 * Protocol, page to engine: "configure-network" (wasm bytes, dims, blob,
 * tensor table), "infer" (requestId, input), "teardown".
 * Engine to page: "network-configured", "network-configure-failed",
 * "inference-done" (requestId, outputs, inferenceMs), "inference-failed"
 * (requestId, message), "network-crashed" (message).
 */
/**
 * The engine loop. Self contained: the worker source is this function's
 * text, so it must not touch anything outside its own body.
 */
export function engineMain(port) {
    const now = () => (typeof performance === "object" && performance ? performance.now() : Date.now());
    let abi = null;
    let handle = 0;
    let dims = null;
    let broken = null;
    const say = (msg, transfer) => {
        if (transfer)
            port.postMessage(msg, transfer);
        else
            port.postMessage(msg);
    };
    const reason = (e) => (e instanceof Error ? e.message : String(e));
    const bindings = (mod, exportsOf) => {
        // supply whatever the generated glue would; the C ABI needs none of it
        const imports = {};
        for (const imp of WebAssembly.Module.imports(mod)) {
            if (imp.kind !== "function")
                throw new Error(`the wasm asks for a ${imp.kind} import named ${imp.name}`);
            const ns = (imports[imp.module] ??= {});
            ns[imp.name] =
                imp.name === "__wbindgen_init_externref_table"
                    ? () => {
                        const table = exportsOf()?.__wbindgen_externrefs;
                        if (!table)
                            return;
                        const at = table.grow(4);
                        table.set(0, undefined);
                        table.set(at, undefined);
                        table.set(at + 1, null);
                        table.set(at + 2, true);
                        table.set(at + 3, false);
                    }
                    : () => {
                        throw new Error(`the wasm called ${imp.module}.${imp.name}, which this engine does not provide`);
                    };
        }
        return imports;
    };
    const configure = async (m) => {
        const mod = await WebAssembly.compile(m.wasm);
        let live = null;
        const inst = await WebAssembly.instantiate(mod, bindings(mod, () => live));
        live = inst.exports;
        live.__wbindgen_start?.();
        const d = m.dims;
        const e = live.mn_create(d.dIn, d.dOut, d.hidden, d.group, d.frames, d.passes);
        if (!e)
            throw new Error("the network rejected the dimensions");
        const enc = new TextEncoder();
        const src = new Uint8Array(m.blob);
        for (const t of m.tensors) {
            const name = enc.encode(t.key);
            const bytes = t.count * (t.dtype === "f16" ? 2 : 4);
            const kp = live.mn_alloc(name.length) >>> 0;
            const dp = live.mn_alloc(bytes) >>> 0;
            // views are taken after both allocations, which can grow memory
            const heap = new Uint8Array(live.memory.buffer);
            heap.set(name, kp);
            heap.set(src.subarray(t.offset, t.offset + bytes), dp);
            const code = live.mn_set(e, kp, name.length, t.dtype === "f16" ? 0 : 1, dp, t.count);
            live.mn_free(kp, name.length);
            live.mn_free(dp, bytes);
            if (code > 1) {
                live.mn_destroy(e);
                const why = ["", "", "has the wrong element count", "is shorter than its count", "has a bad key or dtype"][code] ?? `failed with code ${code}`;
                throw new Error(`tensor ${t.key} ${why}`);
            }
        }
        const gap = live.mn_missing(e);
        if (gap !== 0) {
            live.mn_destroy(e);
            throw new Error(`tensor number ${gap - 1} of the network was never filled`);
        }
        abi = live;
        handle = e;
        dims = d;
    };
    const infer = (requestId, input) => {
        if (!abi || !dims)
            return say({ kind: "inference-failed", requestId, message: "motion-net: the engine is not configured" });
        if (input.length !== dims.dIn)
            return say({ kind: "inference-failed", requestId, message: `motion-net: the input has ${input.length} values, the network takes ${dims.dIn} values` });
        const a = abi;
        let elapsed;
        let frames;
        let code;
        let code0;
        try {
            new Float32Array(a.memory.buffer, a.mn_input(handle) >>> 0, dims.dIn).set(input);
            const start = now();
            const status = a.mn_forward(handle);
            elapsed = now() - start;
            if (status !== 0)
                throw new Error("a tensor went missing before the forward pass");
            const read = (which, n) => new Float32Array(a.memory.buffer, a.mn_output(handle, which) >>> 0, n).slice();
            frames = read(0, dims.frames * dims.dOut);
            code = read(1, dims.hidden);
            code0 = read(2, dims.hidden);
        }
        catch (e) {
            // a trap leaves linear memory in an unknown state; stop for good
            broken = `motion-net: the network engine crashed: ${reason(e)}`;
            abi = null;
            return say({ kind: "network-crashed", message: broken });
        }
        say({ kind: "inference-done", requestId, frames, code, code0, inferenceMs: elapsed }, [frames.buffer, code.buffer, code0.buffer]);
    };
    let setup = Promise.resolve();
    port.onmessage = (ev) => {
        const m = ev.data;
        if (broken) {
            if (m.kind === "infer")
                say({ kind: "inference-failed", requestId: m.requestId, message: broken });
            return;
        }
        if (m.kind === "configure-network") {
            setup = configure(m).then(() => say({ kind: "network-configured", inputLength: m.dims.dIn }), (e) => say({ kind: "network-configure-failed", message: `motion-net: the network did not set up: ${reason(e)}` }));
        }
        else if (m.kind === "infer") {
            const { requestId, input } = m;
            void setup.then(() => infer(requestId, input));
        }
        else if (m.kind === "teardown") {
            void setup.then(() => {
                if (abi && handle)
                    abi.mn_destroy(handle);
                abi = null;
                handle = 0;
                broken = "motion-net: the engine was torn down";
            });
        }
    };
}
