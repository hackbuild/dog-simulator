# scenarios

Lockstep scenarios on a built file. `list.mjs` holds the scenarios,
`run.mjs` records or compares golden traces.

    node tools/build-html.mjs app
    node scenarios/run.mjs record --variant cpg --file dist/dog-simulator.html
    node scenarios/run.mjs compare --variant cpg --file dist/dog-simulator.html

- `golden/cpg/`: every scenario with the neural gait layer off, recorded on
  the app build. Up to commit bc2cf6c they came from legacy/det and both
  builds matched them; from the avoidance fix on (handoff issue 3) the app
  changes behaviour and legacy/det stays as the handoff behaved, so only
  the app build is held to them.
- `golden/neural/`: the scenarios for handoff issues 1 and 3 with the
  neural gait on, app build: `@hackbuild/motion-net` (MIT, clean room)
  runs the network and its `QuadrupedHost`, the yard's `dog/neural.js` (hackbuild-agents) maps
  it onto the dog. Needs `assets-local/quadruped.bin` (CC-BY-NC-4.0),
  served by the runner in place of the pinned upstream URL. `--nnacc` is
  ignored since 2026-11-23: the engine has one fixed order of sums.
  The layer starts off in the app; the variant opens with `&on=L.neural`.
- `golden/neural-legacy/`: the same runs with the legacy network host
  (CC-BY-NC-4.0), legacy/det builds only (`--variant neural-legacy`).
- `reports/`: the results of each record and compare run, expectations
  included. A failing expectation on an issue scenario is the issue
  reproduced.
- `shots/` (outside git): screenshots for a person to look at. They show
  the human model, so they never leave the machine. The suite does not
  claim visual passes.

Two golden sets:

- owner set (`golden/cpg/`, `golden/neural/`): needs the owner asset pack
  in `assets-local/` (the dog model and the human model); with the
  placeholder human the human moves differently and these goldens do
  not apply. Local runs only.
- public set (`golden/public-cpg/`, `--set public`): the build made by
  `node tools/build-html.mjs stub`, which reads no binary asset (box dog
  from `tools/stub-dog.mjs`, placeholder human). CI builds it and
  compares this set on every push.

    node tools/build-html.mjs stub
    node scenarios/run.mjs compare --set public

Goldens are renderer specific. The dog's saliency reads the pixels of
its eye render, so a trace depends on the rasteriser as well as the
code: every golden here was recorded headless on SwiftShader WebGPU
(Chrome 150, macOS 12, arm64). A different Chrome, GPU path or
platform can move every trace with no code change; that is a reason to
re-record on that machine, after checking that nothing else moved.

Motion metrics (`tools/runner/metrics.mjs`) ride along
on every run unless `--no-metrics` is given; they go into the report
under `metrics` and print per scenario. `node scenarios/metrics.mjs
<report.json>` prints them as a table. All computed in lockstep at
1/60 s steps:

- jerk: third difference of world positions, m/s^3, for the dog head,
  hips and four paws and the human head and hips, while the agent moves;
  p50, p95 and max.
- sliding: seconds an agent moves over 0.15 m/s with its heading more
  than 0.6 rad from its motion direction, out of its moving seconds.
- toggles per second: body source (cpg or network), gait label and
  posture target; flicker counts a change undone within 0.5 s.
- frame time: an rAF sampler in one `page.evaluate` call after the trace,
  90 frames of one sim step and one render each, p50, p95 and max, plus
  `window.__prof` per system. Headless SwiftShader at 1360 by 860 unless
  `--size` says otherwise: these compare builds on one machine and say
  nothing about a real GPU. The step waits for the eye readback every
  0.1 sim s as lockstep does. Frame times in a report run with several
  jobs share the cores between Chromes; compare frame times only from
  runs made the same way.

The sampler wraps `window.__sim.step` and steps one at a time; traces
and hashes are unchanged with it on (20 of 20 runs measured).

Motion quality is judged from these metrics and from stills only; nobody
has looked at these runs in a browser at real frame rate.

Trace rows: one every 0.25 sim s, columns in `list.mjs` `COLS`, rounded to
4 decimals, plus an FNV hash over full precision state at every step.

## Trace changes

### 2026-12-03, the yard onto the libraries, step 7b

- agents-views 0.3.2 computes the attention map on @hackbuild/senses
  Saliency (senses 0.1.7). Beside the yard first, on every eye frame:
  1,706 of 1,706 updates gave equal bottom up maps and the same winner
  with bias and inhibition (measured). No golden saw attention (the
  head's look is in no row), so a new scenario, attention (both sets),
  probes the fixation, its cell and value and the inhibited count; it
  was recorded on 0.3.1 and matches on 0.3.2, with all 77 runs equal
  and probes checked. A gain of 0.9 differs in attention, where the
  earlier runs had not seen it.

### 2026-12-03, the yard onto the libraries, step 7a

- agents-views 0.3.1 runs looming on @hackbuild/senses Looming (senses
  0.1.6, with a live threshold) and loads the senses wasm at boot. All
  76 runs match with probes checked (measured, both pages built fresh,
  the stub page booted with no page error first); half the threshold
  differs in choice-herder and memory-goal.

### 2026-12-03, the yard onto the libraries, step 6

- agents-views 0.3.0 runs the yard's springs, noise and samplers on
  @hackbuild/organic (vendored from hackbuild-motion). The yard's kernel
  was aligned with the library's first (agents cbf8101); every set
  recorded again on that build came out byte for byte the same, so no
  golden moved. On 0.3.0 all 76 runs match with probes and fired events
  checked (measured, both pages built fresh). The kernel's noise feeds
  body sway, which no row or probe holds, so the two kernels were also
  run side by side on one seeded stream: 1,684,016 values, no
  difference (measured). With exact springs (Math.exp) in place of the
  yard's fast ones, fetch-roundtrip differs.
- tools/test/lockstep-diff.test.mjs holds the comparison to its rows,
  hash, probes and fired events; it fails on the comparison before.
- package.json names every vendored package at its vendored version;
  tools/vendor-libs.mjs writes them.

### 2026-12-03, the yard onto the libraries, step 5, and probes checked

- `compare` checked the trace rows and the hash only; probes and fired
  events were recorded but not compared, so what the steps above say
  their probes hold was not checked by a compare until now.
  tools/runner/lockstep.mjs `diff` now compares probes and fired events
  as well. On agents-views 0.2.15 all 76 runs match with them checked
  (22 public, 24 owner, 18 owner seed variants, 12 neural; measured,
  both pages built fresh), probes recorded on 0.2.11 (naps), 0.2.12
  (choice), the aligned yard of step 4 (cue) and step 5's first part
  (memory-goal) included.
- memory-goal (new, both sets): memories added, ranked, one forgotten,
  all erased, the importance sum reset, two cortex goals set without a
  model; probes hold the list head, the sum, the goal, the top two
  recalled with their scores and the explore and sniff utilities.
  Recorded on the yard with its memory and goal behind brain methods
  (agents c358dd0) and matched to the bit on 0.2.15, which runs them on
  the library's MemoryStream and GoalBoost. A goal bonus of 0.3 in place
  of 0.35 differs at the probe after the goal is set.

### 2026-12-03, the yard onto the libraries, step 4

- Cue learning had no scenario, so four were added and recorded on
  0.2.13 first: cue-train (a cue and a treat 2.5 s later, five times,
  one new word), cue-punish (told off after cues; the probe holds the
  largest inhibition in the down row), cue-canned (L.learn off) and
  cue-quiet (L.noise off).
- The library's CueLearner differs from the yard's code in small ways,
  so the yard was aligned with it first (agents 1b430ff, see the
  agents CHANGELOG for the list) and every set recorded again on that
  build. The alignment moved 15 goldens: the cue runs, repeat-cue,
  phone-nudge, and four runs with no scripted cue (owner choice-herder,
  parked-in-path, stroll-follow-s2 and neural corridor-pass), where the
  yard's own human gives a cue. Every expectation passes.
- agents-views 0.2.14 (cue learning on the library's CueLearner, on the
  yard's stream) matches those recordings to the bit: 74 of 74 runs, 21
  public, 23 owner, 18 owner seed variants, 12 neural (measured, macOS,
  both pages built fresh). With the yard answering cues from the
  library's own stream instead, cue-train and repeat-cue differ.
- Correction to step 3 below: its local owner, seed and neural runs had
  used pages built from 0.2.12 (run.mjs loads dist/*.html as built).
  Rerun on a fresh 0.2.13 build: 74 of 74 identical. CI builds fresh,
  so the public set was checked on linux each time.

### 2026-12-03, the yard onto the libraries, step 3

- agents-views 0.2.13 (the sampled choice, its dwell and its reaction
  latencies from the library's Chooser, stepped on the yard's own random
  stream; the yard keeps its pending switch and the argmax path): no
  scenario ran a personality, sampling off or noise off, so three were
  added and recorded on 0.2.12 before the swap. choice-herder: reactivity
  1.4 and independence 1.5, a thrown ball. choice-argmax: L.sample off.
  choice-quiet: L.noise off. Their probes hold the act, how it was
  chosen, the next look rounded to 1e-4 s and any pending switch. On
  0.2.13 every golden matches to the bit, hash included: 17 public, 19
  owner, 18 owner seed variants, 12 neural (measured, macOS).

### 2026-12-02, the yard onto the libraries, steps 1 and 2

- agents-views 0.2.11 (drive, reward of an act and body clock from
  @hackbuild/drives): all 56 goldens (13 public, 31 owner cpg, 12
  neural) kept every row, probe and event; only the trace hash moved.
  The hash folds in the full precision state each step, and the wasm's
  exp and pow differ from V8's in the last bit. All were recorded again,
  every expectation passing, except the 18 owner seed variants (the -s2,
  -s21 and other seed files of six scenarios), missed then and found in
  the audit of 0.2.12: recorded on 0.2.12, every row, probe and event
  equals the old file, the hash moved, every expectation passes. CI runs
  only the public set, so it did not see them.
- agents-views 0.2.12 (the stage machine of a sleep from the library's
  Sleep, stepped on the yard's own random stream): no earlier scenario
  lay down to sleep (phone-nudge-late only reached the circling), so
  three were added and recorded on 0.2.11, the yard's own machine, before
  the swap. nap: high pressure, onset, NREM and REM, the pressure set low
  in the first REM and the dog gets up. nap-long: the same left alone,
  two or more REM stages with brief wakes between. nap-toggle: L.sleep
  off on the walk to the spot and on again once lying there; the dog
  stays in the walk stage and the pressure keeps rising. On 0.2.12 all
  three match to the bit, hash included, in both sets on macOS. On linux
  x64 (CI) nap and nap-long in the public build differ from the macOS
  goldens in the trace hash from 16.75 s, rows, probes and events equal;
  the yard before the swap gives the same linux hashes (8016797f,
  73de6cbb), so the swap matches to the bit there too and the difference
  is older: something on that path rounds differently between the two
  machines. Those two run in the owner set only (`sets: ["owner"]` in
  list.mjs); nap-toggle stays in the public set. The review build
  before the fix failed nap-toggle (it copied the library's awake stage
  and the pressure fell), and a build that lay down on the library's own
  stream failed nap-long.

### 2026-12-01, the three natural variants decided

The three expectations that failed since recording, one decision each.

- scent-trail: the setup and the behaviour were wrong. The squirrel
  spawned at 1 s and the dog chose its own acts after the chase, so on
  seed 8 it never sniffed; the old pass came from a second squirrel and
  a search object left over from an interrupted sniff (review). The
  scenario now starts a fresh sniff search once the squirrel is gone,
  drops the choice the chase's end had queued, holds the next squirrel
  off, and counts a decide only after that. The dog then cast crosswind
  and missed the trail: a chase stops its body about 0.75 m short of
  the trail at the tree, and it smelled only under its body. The yard
  now smells at the nose too and the search reads the ground one step
  around it (agents-views 0.2.10): 1 of 6 seeds reached decide before,
  5 of 6 after; seed 8 fails on the old yard and passes on the new
  (seeds 2, 3, 5, 8, 13, 21, measured). Seed 3 still fails: there the
  chase ended about 3 m from the trail (measured).
- Traces with agents-views 0.2.10: public set 13 of 13 identical after
  scent-trail and phone-nudge-late were re-recorded, every expectation
  met. Owner set: 7 of 31 cpg runs (fetch-roundtrip, parked-in-path,
  scent-trail, reunion-errand, stroll-follow, fetch-walkoff seed 21,
  corridor-pass seed 3) and 2 of 12 neural runs (corridor-pass,
  fetch-walkoff seed 4) moved and were re-recorded, every expectation
  met; on the old yard fetch-roundtrip and parked-in-path matched
  their goldens (measured).
- stroll-squirrel: the expectation was wrong. The dog chases the
  squirrel for 12.5 s mid walk (seed 9), which alone takes the share
  within 3 m to 79 percent; outside the chase it is 91 percent and it
  is back within 3 m 1.75 s after the chase ends (measured). The
  expectations are now following outside chases (80 percent) and back
  within 3 m inside 6 s of each chase, which also requires a chase and
  fails one still running when the walk ends; seeds 2, 3, 9 and 21 pass
  (measured). Same trace, golden unchanged.
- phone-nudge-late: the expectation was wrong. He pets the dog for 19 s
  early on, so its social drive is 0.31 at the call and 0.44 at most by
  the end (seed 11, measured), under the 0.55 a nudge needs. The
  expectation is now that the dog nudges only when it wants company;
  seeds 2, 3, 11 and 21 pass (measured). Same trace, golden unchanged.
  phone-nudge keeps the positive case with the drive set to 0.8.

### 2026-11-23, clean-room motion-net

`vendor/gait` and `vendor/motion-net` re-vendored from hackbuild-motion
babcc9f. motion-net is the clean-room MIT rewrite (a509079, engine
babcc9f): a network engine in a worker and a `QuadrupedHost` that pins
stance paws and runs its own speed and turn loops. The earlier
`app/src/dog/neural.js` was deleted unread and written again against the
new API; lockstep awaits each prediction after the step that asked for
it, so a prediction lands on the same step on every run.

- cpg: 31 of 31 owner goldens identical on the final build, 29 of 31
  passing as before (measured).
- public set: 13 of 13 identical, 10 of 13 passing as before (measured).
- neural: every trace differs from the first prediction, so
  `golden/neural/` is re-recorded on the new build. Expectations, 12
  issue runs: 12 of 12 with the earlier host (as recorded), 9 of 12 with
  the first cut of the new adapter, 12 of 12 after the adapter fixes
  below (measured). The 3 failures were corridor-pass seeds 2, 3 and 21,
  human stall 2.75, 2.5 and 2 s (measured): on the call the dog ran up to
  2 m past him, since the network slows from 3 m/s over about a second
  and its Sit style does not brake, then crossed his path as he set off.
  The re-recorded goldens replay 12 of 12 identical (measured).
- Adapter rules while the network drives (`NG` in neural.js, read by
  body.js `steer`): heading loops at half gain (at full gain the heading
  swung about 1 rad either side of the goal, measured); a goto approach
  capped by a 1.2 m/s^2 stopping profile (stall on corridor-pass seeds 2,
  3, 21 fell to 1, 1.5 and 0.75 s, measured; longer linear ramps of 1.8 to
  3.5 m left 1.5 to 3.25 s); Sit and Lie styles held until the root is
  under 0.3 m/s; a root faster than asked is asked for less in proportion.
- Gait on the app rig, lockstep, a circle of radius 7 m
  (`tools/runner/gait-probe.mjs`, last 8 of 16 s per speed): the motor
  asked 0.39, 0.84, 1.91 and 2.48 m/s and the root ran 0.39, 0.78, 1.79
  and 2.29 m/s (92 to 100 percent); stance paw slide per step p50 0 mm at
  each speed, p95 9.7, 3.5, 9.6 and 7.9 mm, of which the host's own paws
  account for 9.7, 2.4, 9.0 and 7.7 mm (measured,
  `reports/gait-probe.json`). Before the paw offset was held in the world
  during stance the p50 was 2 to 3 mm (measured).
- `tools/build-html.mjs --infer` (legacy/det with the earlier kernels)
  is removed: it spoke the earlier motion-net API. `golden/neural-legacy`
  is unchanged.

### 2026-11-23, audit fix pass

- hackbuild-agents packages re-vendored at 510158c (was d369aa54):
  29 of 29 cpg and 12 of 12 neural owner goldens identical (measured).
- The audit called the dog's held passing side dead code. Removing it
  moved 8 of 46 cpg owner runs (measured), so it ran; it was restored.
- The app changes of this pass (pinned model loads, wall clock gait
  health, seeded real time) leave the owner
  goldens identical: 29 of 29 cpg and 12 of 12 neural replayed on the
  final build (measured).
- Setups named in the labels: stroll-follow holds the squirrel off,
  phone-nudge sets the social drive to 0.8. The drive rises 0.0032 per
  s apart from him at tempo 1 (0.32 per 100 s, computed from brain.js)
  and falls 0.01 per s within 1.8 m of him; the goldens show 0.2 to 0.3
  per 100 s (measured). An earlier note here said 0.1 per 100 s. Open
  issue: a dog that stays near him drains the drive the nudge needs.
- New natural variants, owner set, recorded on the final build:
  stroll-squirrel (no squirrel hold, seed 9) passes; the audit rerun of
  the same walk passed on seeds 9 and 3 and failed on 2 and 21 (shares
  0.833, 0.623, 0.805, 0.757 on seeds 9, 2, 3, 21, measured).
  phone-nudge-late (no drive setting, the call at 80 s, seed 11) fails:
  no nudge in the 45 s call. Both are open issues.
- Public set, 13 scenarios recorded on the public build and replayed
  13 of 13 identical on the same machine (measured); 10 of 13 meet
  their expectations: scent-trail, stroll-squirrel and phone-nudge-late
  fail, as on the owner build or worse (the box dog and placeholder
  human walk differently).
- Owner set replayed on the final build: 31 of 31 cpg (29 plus the two
  variants) and 12 of 12 neural goldens identical (measured).

### 2026-11-23, hackbuild-agents packages, one at a time

Each adoption is its own commit and held the 29 cpg and 12 neural
goldens identical (measured), 28 of 29 and 12 of 12 passing, unless the
entry says otherwise. The packages come from `vendor/` (hackbuild-agents
commit in `vendor/lock.json`).

- tunables: `TUNE.v`, `TV` and `ON` read and write a
  `@hackbuild/tunables` registry (master layer `L.organic`, saves as
  `{ ver: 2, d }` under the old storage key, a first format save keeps
  its personality through `migrate[0]`). The app keeps its own panel.
- senses: the looming check takes `angularSize` and `timeToContact`, the
  heard azimuth `localizeSound` (same Box Muller draw order, same front
  back mirror). The wasm parts (Saliency, OdourField, Sniffer, Tracker,
  PerceptMemory, OccupancyGrid) are not adopted: each would replace a
  JavaScript sense with a different algorithm or draw order, so the
  traces could not hold. The bundle grew 256 bytes (tree shaken).
- drives: the cortex and the human's model calls go through
  `InferenceScheduler` (one call at a time, a minimum interval; neither
  runs in lockstep). The first automatic cortex call no longer waits 60 s
  after load. `bodyClock` is not adopted: the wasm one differs from the
  app's by one ulp in 123 of 2,000,000 sampled hours (libm exp against
  V8, computed in Node), which would move the hash, since fatigue is part
  of the traced state. Drives, Chooser, CueLearner, Sleep and
  MemoryStream are not adopted: different algorithms and draw orders
  from the app brain.
- scenario: `tools/runner/chrome.mjs` opens Chrome through
  `@hackbuild/scenario`'s `open()` with the app's routes (the font sheet
  as a fixed body, the pinned local files, the npm CDN map). The app
  keeps its launch retry (three tries; a loaded machine took over 30 s to
  start Chrome) and moves onnxruntime warnings out of the error list. The
  lockstep loop, metrics and scenario list stay in the app: the
  package's runner reports in its own shape, and the app's metrics run
  in the page.
- mover: not adopted. `Steerer` is a different passing algorithm from
  `app/src/sim/passing.js`, removed at step 8b (a potential field with yields and its own
  stall rule against the app's side rule, dog circles and step aside),
  and the capsule `World` would replace Rapier. Either moves every trace
  where the human and the dog meet; the app keeps its own.
- cameras: the side view is a `Follow` camera placed 2.4 m off the dog's
  left and 0.3 m ahead, as before. Render only; lockstep never moves the
  main camera. Looked at as a still: on entering the side view the
  camera now snaps to its place where it used to glide (the first
  `Follow.update` snaps).

### 2026-11-23, one motor state, f64 sums kept

The gait ring, frequency, duty and source label read one
`@hackbuild/gait` MotorState: the network's from the host's phase
estimator, the pattern generator's from its oscillator. The app's own
touchdown clock (`legClock`) is gone. Trace neutral: 12 of 12 neural and
29 of 29 cpg goldens identical (measured). motion-net's `NeuralFallback`
is not used: it wants the procedural gait as a `LocomotionBackend` with a
root, which this app's pattern generator is not; the app keeps its own
switch, with the same rule (stale or slow predictions hand the body back
for 2 s).

f32 sums were tried and not taken. App build, `--nnacc f32` against the
f64 goldens: 12 of 12 traces differ, 11 of 12 expectations pass
(fetch-walkoff seed 21 circles past 4 pi with the ball), against 12 of
12 with f64. In the legacy host the f32 traces part from the f64 ones
between 0.25 and 3.5 sim s (measured), 11 of 12 pass in both. f64 stays
the default; f32 ran a full 16 frame decode in 20.0 ms against 56.5 ms in
Node (motion-net README, measured), the app decodes 9 frames.

### 2026-11-23, the neural gait moves to motion-net

Kernel parity in place: legacy/det built with its network kernels
replaced by motion-net's CPU model (`node tools/build-html.mjs legacy
--mods legacy/det/src --infer motion-net-f64`), host unchanged, replays
12 of 12 `golden/neural-legacy` traces identical (measured), 11 of 12
expectations as before (corridor-pass seed 3 stalls the human). Wall time
for fetch-walkoff 192 s against 517 s with the legacy kernels (measured,
loaded machine, same job count).

The app build now runs the network: motion-net's `CodebookGait` host and
an MIT retarget written for this app. The host carries four fixes over
the legacy host (speed controller integrates its error, a playhead per
sequence so a timescale change never jumps, the request stamped after the
pose update, the standing root hold only without predicted travel), plus
`follow()` now moves the sequences in play (hackbuild-motion 98e32a3:
before it, a root pushed out of the human read 20 to 27 m/s of speed and
snapped back each step). The bind pose is computed from the network
(Idle guidance fed back six times), not read from the legacy bind.json.
So every neural trace differs from `golden/neural-legacy` from the first
row; `golden/neural` is recorded fresh on the app build with f64 sums.
`golden/neural-legacy` also predates the app's avoidance, stroll and
bench fixes, so the two sets differ in behaviour as well as in the gait.

Expectations, 12 neural issue runs: legacy host 11 of 12, app 12 of 12.
corridor-pass seed 3 no longer stalls the human: 4 s of stall (computed
from the trace, walk tasks) to 0 s. Human stall elsewhere moved within
0 to 1.5 s (fetch-walkoff seed 21 2 to 1 s, corridor-pass seed 2 0 to
1.5 s, parked-in-path seed 4 0 to 0.75 s).

The 29 cpg goldens replay identical on the new app build (the network is
never loaded with `L.neural` off); 28 of 29 pass, as before.

### 2026-11-23, stroll follow, phone nudge, bench sit

Seed sweep 9 (or 11, 12), 2, 3, 21 for each, cpg, app build; goldens
for the sweep seeds are new.

- bench-sit: the sit task stood him up when the dog brought the ball
  within 2 m. He now stays seated, says so once, and the ball waits at
  his feet. New expectation: he stays on the bench for the whole run;
  the old golden failed it (up at 27.5 s), now 4 of 4. The old facing
  expectation passed by seed luck before and still passes, 4 of 4. Other
  traces where the dog brings the ball to the seated human diverge from
  that moment: fetch-roundtrip (16.5 s), crouch-greeting, scent-trail,
  fetch-walkoff seeds 2 and 4, parked-in-path seeds 2, 4, 21.
- stroll-follow: the dog hung 2 to 3 m back because sniff detours
  started up to 3 m behind him and it trotted only past 3 m. Detours now
  start within 1.6 m and a lag past 1.8 m is closed at 2.2 m/s. Measured
  share of the walk within 3 m with the squirrel held off: 0.56, 0.79,
  0.74, 0.88 without this change (seeds 9, 2, 3, 21) and 0.96, 0.85,
  0.93, 0.95 with it, 4 of 4 pass. The first squirrel spawns at 25 s in
  every run and the chase plus the way back costs 12 to 18 s of the 55 s
  walk; with it, on an earlier build of this change, the share was 0.62
  and 0.76 on seeds 2 and 21 and passed on 9 and 3. The scenario now
  holds the squirrel to 70 s, since it measures following. Remaining:
  the dog leaves any walk for a squirrel and does not answer a recall
  mid chase (tried, then dropped).
- phone-nudge: the nudge needs a social drive over 0.55; the drive
  starts at 0.40 and rises about 0.1 per 100 s, so no 45 s call could
  reach it. Behaviour unchanged; the scenario sets the drive to 0.8 and
  passes 4 of 4 (before the setting: 0 of 4).

Still failing, diagnosed, not in scope: scent-trail (the dog spends the
minute on chase, fetch and greet before any sniff search; the old pass
came at 57 of 60 s).

### 2026-11-23, avoidance stall (handoff issue 3), app build only

`app/src/sim/passing.js` and its hooks (a rule from earlier
builds): the human passes the dog on a side picked from where the
dog will be in 0.5 s and held at least 1 s; the dog is two circles
along its body for him; the dog steps aside when it stands in his path
(within 0.6 m of his line, his goal away from the dog), timed out at
2.5 s; a stall detector gives him a side waypoint after 2 s under
0.2 m with a goal and no turn; the dog holds its side of him for 1 s
too (the human is the 'you' entry of the obstacle list, scene.js, moved
by human.js every step). Two more causes turned up in the stalled runs:

- corridor-pass seed 21: the human stood 4 s because the kneel layer
  of the pet task before kept playing through its hold window after the
  task changed. A task change now sends a held kneel straight
  to its stand up (1.3 s), unless the new task kneels too.
- reunion-errand, after the change above: the dog kept fetching to a
  human who had left through the gate for 100 s and never waited at the
  door. Fetch now scores zero while he is away.

Human stall seconds (computed) on the issue 3 sweep, before and after:
parked-in-path seeds 3, 4, 21: 0, 0, 4.25 to 0, 0, 0.5; seed 2 (new) 0;
corridor-pass seeds 3, 4, 21: 1.5, 0, 4.75 to 1.5, 0, 1.5; seed 2 (new)
0.5. All 8 pass, against 6 of 8 before. fetch-walkoff seed 3 now meets
its delivery and turning bounds as well.

Trace changes: every scenario where the human walks near the dog
diverges from the first close pass (side rule and dog circles, measured
by turning each piece off in turn): corridor-pass, fetch-walkoff,
parked-in-path, reunion-errand (2.25 s), stroll-follow (3.25 s),
crouch-greeting (9.5 s), repeat-cue (14.25 s), scent-trail (32 s),
bench-sit (37 s). fetch-roundtrip and phone-nudge are identical.
Expectation outcomes elsewhere did not move.

### 2026-11-22, the owner's five fixes (lessons from earlier builds)

Ported to `app/src` and `legacy/det/src` together; both builds give the
same hash on all 20 cpg runs (measured). Goldens re-recorded on
legacy/det.

- settings saved as `{ ver: 2, d }` with the defaults left out, older
  saves keep only the personality: trace neutral (lockstep reads no
  saved settings).
- touchdown timed phase, duty and stride frequency for the network gait,
  and the frequency chip reading the active source: trace neutral (cpg
  runs never call it; the trace does not hold instrument values).
- per system profiler `pm(label)` into `window.__prof`, shown on hover
  of the fps chip: trace neutral (wall clock only).
- owned scratch vector in place of `nk.clone()` in `lookAt`: trace
  neutral (`nk` already was `tmpV[6]`).
- cortex minimum interval 12 to 25 s: trace neutral (no cortex in
  lockstep).
- atan2 seam hysteresis on the head yaw: changes every trace. For a
  target behind the dog the head keeps the side it turned to instead of
  whipping across, which moves the eye camera (what the dog sees and
  attends to), the mouth and the carried ball, so behaviour choices
  shift within the first second. A build with only this fix reverted
  gave identical traces to the old goldens on fetch-roundtrip,
  crouch-greeting and repeat-cue (measured).

Expectation outcomes that moved with the new traces (cpg): bench-sit
fail to pass (the dog stays idle and plays instead of fetching until
22 s, so the human is still seated facing out past 15 s; at 26 s the
ball still stands him up), scent-trail pass to fail (the old run
reached the decide phase at 57 of 60 s; the new run spends the minute
on chase, fetch and greet), fetch-walkoff seed 3 now also misses the 20 s
delivery bound. With the legacy network host (golden/neural), corridor-pass
seed 3 now stalls the human (1 of 12 neural runs; 0 of 12 before).

## Metrics, 2026-11-23, app build after all fixes

`reports/compare-cpg.json`, `-issues.json`, `-sweep.json` (29 goldens,
all identical, 28 pass; frame times again from parallel headless runs).
Computed, against the table below:

- Dog sliding falls where the human and dog used to meet: fetch-roundtrip
  3.8 to 0.4 of about 21 to 25 moving s, parked-in-path 2.8 to 1.1,
  fetch-walkoff seed 3 3.7 to 0.3. Highest left: scent-trail and
  bench-sit seed 3, 2.9 s each. Human sliding at most 2 s of 82 (stroll).
- Posture target toggles in parked-in-path 2.0 to 1.6 per s; up to 2.0
  per s in stroll-follow seed 21. Gait label toggles 0.1 to 1.2 per s.
- Frame time, fetch-roundtrip alone at 420 by 280 (`compare-cpg-frames-
  before.json`, `-after.json`): p50/p95/max 100/382/384 ms before, 100/
  267/367 ms after. Headless SwiftShader with the eye readback awaited;
  no claim about a GPU.

## Metrics, 2026-11-22, app build after the five fixes

`reports/compare-cpg.json` and `compare-cpg-issues.json`, computed in
lockstep (frame times from 8 headless Chromes on 8 cores, not usable
beyond a rough order).

- The dog slides: heading more than 0.6 rad off its motion for 3.8 of
  24.7 moving s in fetch-roundtrip, 2.8 of 17.9 s in parked-in-path, 3.7
  of 48.9 s in fetch-walkoff seed 3; under 0.5 s in most others. The
  human slides under 1 s everywhere.
- Posture targets toggle 0.2 to 2.0 times per s, with up to 22 changes
  undone within 0.5 s (parked-in-path): the busiest signal of the three.
  Gait labels 0.5 to 1.2 per s. The body source never switches (cpg).
- Jerk p95: dog head 600 to 2500 m/s^3, hips 370 to 1340, paws 5900 to
  13400. In fetch-roundtrip the human head is below the dog head at p50
  (94 against 191) and above it at p95 (3944 against 1619).

## Findings, 2026-11-22, legacy/det build

Measured in lockstep (sim seconds, not real frame rate). Motion quality
was not judged; screenshots were looked at as stills only.

- Issue 1 (fetch while the human walks off): not reproduced. The ball
  reached the human within 20 s in all 8 runs (seeds 2, 3, 4, 21; CPG and
  neural). One CPG run (seed 3) turned 5.2 pi near the human while holding
  the ball, over the 4 pi bound, and still delivered. Lockstep answers each
  gait prediction inside its step, so the stale prediction path the
  handoff saw at simSpeed 3 cannot occur here.
- Issue 3 (avoidance stall): stall expectations fail in 2 of 7 CPG runs:
  corridor-pass seed 21 (the human stands 4.75 s with a walk goal and the
  dog 0.7 m away) and parked-in-path seed 21 (4.25 s, in a later planner
  wander with the dog 3.4 m away). 0 of 8 neural runs. Cause not isolated.
- Other failing expectations: stroll-follow (dog within 3 m for under 80
  percent of the walk), phone-nudge (no nudge in 45 s), bench-sit (the dog
  brings the ball, which stands the human up by design).

Step 7c, 2026-12-04. The scent plume, the wind and the ground trail are
@hackbuild/senses OdourField on the yard's stream (senses 0.1.9,
agents-views 0.3.4). 101 of 101 runs match with probes checked.
reunion-errand, choice-argmax and memory-goal were recorded again:
every row, probe and event is unchanged and only the hash moved,
because Rust's exp and V8's Math.exp differ in the last bit on about 7
of 20,000 concentration queries (measured). A puff rate of 0.9 differs
in scent-trail and fetch-roundtrip.

Step 7d, 2026-12-04. The sniff clock, the whiff test and the plume
search are @hackbuild/senses Sniffer and Tracker on the yard's stream
(senses 0.1.10, agents-views 0.3.5). No run depended on the sniff rate,
so plume-search was added and recorded on agents-views 0.3.4 in all
three variants: a 30 s goal holds the dog to sniffing with no trail,
and the tracker surges and casts (seed 5; seeds 2 and 8 also do, seed 3
goes to the bowl, measured). 101 of 101 runs and plume-search match to
the bit. A sniff rate of 0.9 differs in plume-search; a bout rate of
0.8 differs in 8 public runs.

Step 7e, 2026-12-04. The dog's percepts and remembered positions are
@hackbuild/senses PerceptMemory on the yard's stream (senses 0.1.11,
agents-views 0.3.6). Two runs were added and recorded on agents-views
0.3.5 in all three variants. fetch-classic: a long fetch with the
organic layer off, so the older vision range rule and no memory drift.
fetch-lost: the ball moves in flight to a far corner, so the dog runs
to where it last saw it, searches and forgets it (at 11.5 s, measured).
107 of 107 runs match to the bit. Dropping the bowl and bed as fixed
landmarks differs in 24 of 24 public runs, recall without drift in 15,
a give up that keeps the library's memory in fetch-lost. Not caught by
any run: the older range rule switched off (the dog chases the ball and
stays within 13.9 m of it, where both rules see it; the rules part at
16.2 m, computed) and the detector's salience boost (no run loads the
detector). The library's own test covers both.


Step 8a, 2026-12-04. The human's steering is @hackbuild/mover's
Steerer (mover 0.2.4, agents-views 0.3.7): his heading, the side he
holds past the dog and the stall waypoint. This changes behaviour, so
it was judged on every expectation of the public set over seeds 1 to
6, old against new: 156 runs each with no errors, five checks up by
one seed and five down by one (measured). Seeds 7 to 18 on
stroll-squirrel, stroll-follow and plume-search flip both ways, 4
against 3 at most (measured). parked-in-path's stall check now reads
the scripted walk only (before 15.5 s), since a wander he starts
himself later may begin with his stand up from a pet, held in place.
Every golden was recorded again on agents-views 0.3.7 (neural-legacy
stays on its legacy build). On the old yard the human's approach to pet
the dog never arrived while the dog stood against him, so the pet task
ran its 20 s out; on the Steerer he arrives, kneels, pets for 5.5 s and
moves on, and the dog keeps offering the ball while he sits, phones or
wanders. fetch-walkoff's circle check summed slow turns over the whole
run, past 4 pi over 40 s on neural seeds 3, 4, 8 and 21 (old yard 0 of
8 on seeds 1 to 8, measured), so it now reads the walk off, the 20 s
after the pick up, as the delivery check does. Every old golden passes
it. Neural seed 21 still fails it (4.1 pi, measured): after the walk he
starts another wander where the old run petted the dog. Failing after
recording: neural fetch-walkoff seed 21 (above), nap-toggle (0 of 6 on
seeds 1 to 6 with either yard, measured), nap-long, phone-nudge-late and
stroll-follow seed 21.
reunion-errand's "greets him on return" check passes on the greet
before he leaves; the return greet falls in his next task (seeds 1
and 2, measured), so the check is weak and kept as it was.

Step 8a on CI, 2026-12-05. fetch-roundtrip and crouch-greeting replay
with every row equal on linux x64 but their full precision hash parts
from the macOS arm64 golden, between 18.25 and 18.5 s and between 12.25
and 12.5 s (CI report, measured). The render size does not move either
trace (300 by 200 against the default, identical, measured), so the
cause is CPU math, not the renderer. In both steps the human makes no
mover call (kneeling for a pet, watching) and the dog is in its fetch
drop and keep away, yard code unchanged since 7e; the new paths reach a
state that differs by platform, as nap and nap-long did. Both move to
the owner set; the cause is not isolated.

Step 8b, 2026-12-05. The dog's heading and its yield to the human are
@hackbuild/mover's Steerer (mover 0.2.5, agents-views 0.3.8); the
yard's sim/passing.js is gone and the fence push stays the yard's own.
A walking dog holds its line and passes him; a standing dog in his
path, after a greet too, steps aside, sliding along the fence near it.
Judged on every expectation of the public set over seeds 1 to 6, old
against new: 144 runs each with no errors, four checks down by one seed
and seven up (measured). Seeds 7 to 18 on the four that dropped
(measured): ball back within 20 s 11 to 12, greets on return 11 to 10,
obeys each cue 11 to 10, memory 12 to 12. Both new greet misses greet
him a step after he takes up his phone, outside the errand the check
reads (the weak check noted at 8a). Owner only runs on seeds 1 to 6:
nap checks up by one seed, the rest equal (measured). corridor-pass
and parked-in-path pass on every seed; the stills at 8 and 9 s show him
passing beside the dog. Every golden was recorded again on agents-views
0.3.8 (neural-legacy stays on its legacy build). corridor-pass's stall
check now reads the scripted walk up to his first other task: on owner
seeds 2 and 3 a wander he started himself at 19 s and 38.5 s began with
his stand up, held in place, with the dog 3 m and 13 m off (measured).
Every old and new corridor golden passes it. Failing after recording,
each at its default seed only: stroll-squirrel (owner two checks,
public one), nap-toggle, public fetch-walkoff, reunion-errand and
cue-canned, owner fetch-walkoff seed 21. nap-long, phone-nudge-late and
stroll-follow seed 21 pass again.

Step 8b on CI, 2026-12-05. fetch-lost, stroll-squirrel and
choice-argmax replay on linux x64 with their first rows equal to the
macOS arm64 golden (only the first differing row was read; rows are
rounded to 4 places) but part on the full precision hash, at 15.75, 83.75 and
26 s (CI report, measured). They join the owner set as
fetch-roundtrip, crouch-greeting, nap and nap-long did; the public set
holds 21 runs. Seven public runs now sit in the owner set for a
platform last bit whose cause is not isolated: the next step that moves
traces should find it before moving more (the dog's vision readback is
one place to look, since attention's focusV parted on SwiftShader).

The platform cause, 2026-12-06. V8 hands Math.pow, ** and Math.tanh to
the system math library, which differs in the last bit between macOS
arm64 and linux x64 on some inputs; sin, cos, exp, log, sqrt, atan2,
hypot and the rest matched over 200,000 seeded inputs each (measured,
Chrome 150 and 158). The first sim value to part was the human's speed,
from Math.pow in his steering. organic 0.1.5 and agents-views 0.3.9
take non integer powers from exp and log and write squares as products,
and a test in each keeps Math.pow, ** and Math.tanh out. On a branch,
all 28 public runs recorded on the Mac replayed equal on linux CI
(measured), so fetch-roundtrip, fetch-lost, crouch-greeting,
stroll-squirrel, nap, nap-long and choice-argmax are back in the public
set. Judged on seeds 1 to 6 of the public set, old and new: 168 runs
each with no errors, 213 of 234 checks passed on both, no check moved
(measured). Goldens recorded again: 89 of 89 replay identical, and the
checks that fail are the ones listed at step 8b (measured). The dog's eye pixels still differ by platform (SwiftShader
on CI, Metal here), so its saliency map does; attention snaps to
discrete targets and no sim value followed in these runs (measured),
left open for the gpu saliency work in step 10.

Step 9, 2026-12-08. The dog walks on @hackbuild/gait 0.1.5 (agents-views
0.3.10): the library's oscillator, tables and standing steps with the
yard's tuning, and the yard's own feet slide while it stands posed, as
before. The brain, senses and steering read the mover through one
descriptor (yard dog/loco.js); on the build before that change all 30
public runs replay identical (measured). Two new public scenarios:
gait-footfalls, two chases and a stroll with stance read 30 times a
second (trot diagonals together on 94 to 99 percent of settled frames,
walk feet down 0.63 to 0.66 of the time against the table's 0.64,
seeds 1 to 6, measured), and pose-feet, all four feet planted while
posed, which fails on the library's standing steps (measured, the
build before the slide). Judged on seeds 1 to 6 of the public set, old
against new: 168 runs each with no errors, 210 of 234 old checks
passed against 213; seeds 7 to 18 on the eight checks that moved, 105
of 132 against 102 (measured). Over 18 seeds the one check still lower
is stroll-follow with the squirrel held off, 13 of 18 against 16 of 18
(measured), watched. Goldens recorded again; the pace or trot draw now
comes from the library's stream, so every trace differs from step 8b.
