// The golden comparison: a trace equals its golden only when its rows, hash, probes and fired events
// all do. Until 2026-12-03 it read the rows and the hash only, so probed state went unchecked.
import { test } from "node:test";
import assert from "node:assert/strict";
import { diff } from "../runner/lockstep.mjs";

const base = () => ({ rows: [[0, 0, "idle"], [1, 0.25, "sniff"]], hash: "ab12", probes: [[0, ["awake", 0.5]], [1, ["onset", 0.5]]], fired: [[0, 1.5]] });

test("equal traces are identical", () => {
  assert.equal(diff(base(), base()), null);
});

test("a row, the hash, a probe or a fired event that differs is a difference", () => {
  const row = base();
  row.rows[1][2] = "eat";
  assert.equal(diff(base(), row).row, 1);
  const hash = base();
  hash.hash = "ab13";
  assert.deepEqual(diff(base(), hash).hash, ["ab12", "ab13"]);
  const probe = base();
  probe.probes[1][1][1] = 0.5000001;
  assert.equal(diff(base(), probe).probes, 1);
  const fired = base();
  fired.fired.push([1, 3]);
  assert.equal(diff(base(), fired).fired, 1);
});

test("a golden recorded before probes existed compares its rows and hash only", () => {
  const old = base();
  delete old.probes;
  delete old.fired;
  const now = base();
  now.probes = [];
  now.fired = [];
  assert.equal(diff(old, now), null);
});
