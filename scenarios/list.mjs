// Scenario list. Each scenario runs in lockstep from a seed.
// Actions are page code with h = window.__hackle; `when` actions fire once,
// at the first 0.25 s probe where the condition holds. Expectations read the
// trace rows (column names in COLS) and the probe values.
export const COLS = ["step", "t", "dogX", "dogZ", "dogYaw", "dogV", "humX", "humZ", "humYaw", "humV", "ballX", "ballY", "ballZ", "hunger", "fatigue", "play", "social", "hour", "tgtX", "tgtZ", "cur", "sub", "task", "held", "gait", "hash"];
export const row = (r) => Object.fromEntries(COLS.map((c, i) => [c, r[i]]));

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const place = (who, x, z, yaw) =>
  who === "dog"
    ? `h.dog.pos.set(${x}, h.dog.pos.y, ${z}); h.dog.yaw = ${yaw};`
    : `h.HUM.pos.set(${x}, h.HUM.pos.y, ${z}); h.HUM.yaw = ${yaw};`;
// probe frames of a gait scenario where gait k (walk 0, pace 1, trot 2) has held 90 percent of the
// mix for half a second (15 frames at 30 a second; the leg phases settle after a change) and the
// dog moves faster than vMin m/s: [standing, stance bits LF RF LH RH, mix, speed]
const gaitFrames = (probes, k, vMin) => {
  let held = 0;
  return probes.map(([, p]) => p).filter((p) => { held = !p[0] && p[2][k] >= 0.9 && p[3] > vMin ? held + 1 : 0; return held > 15; });
};
// a side view framing the dog and the human
export const sideShot = `h.setCam(1); const D = h.dog.pos, H = h.HUM.pos; const mx = (D.x + H.x) / 2, mz = (D.z + H.z) / 2, s = Math.max(4, Math.hypot(D.x - H.x, D.z - H.z) * 1.2 + 2.5); h.controls.target.set(mx, 0.6, mz); h.camera.position.set(mx + s * 0.8, 2.4, mz + s * 0.6); h.controls.update();`;

/** seconds where an agent with a goal moved under 0.2 m over the previous 2 s */
export function stallSeconds(rows, who, hasGoal) {
  const R = rows.map(row);
  let s = 0;
  for (let i = 8; i < R.length; i++) {
    const a = R[i], b = R[i - 8];
    if (!hasGoal(a)) continue;
    const d = who === "dog" ? dist(a.dogX, a.dogZ, b.dogX, b.dogZ) : dist(a.humX, a.humZ, b.humX, b.humZ);
    if (d < 0.2) s += 0.25;
  }
  return s;
}

/**
 * whether the dog chases on the walk and after every chase that starts on it is within 3 m of the
 * human inside `within` s of the chase ending; a chase still running when the walk or the run ends
 * fails
 */
export function backAfterChase(R, within) {
  let chased = false;
  for (let i = 1; i < R.length; i++) {
    if (!(R[i].cur === "chase" && R[i - 1].cur !== "chase" && R[i].task === "stroll")) continue;
    chased = true;
    let j = i;
    while (j < R.length && R[j].cur === "chase") j++;
    if (j >= R.length || R[j].task !== "stroll") return false;
    const back = R.slice(j).find((r) => dist(r.dogX, r.dogZ, r.humX, r.humZ) < 3);
    if (!back || back.t > R[j].t + within) return false;
  }
  return chased;
}

/** whether the social drive was over `over` in the `secs` before each nudge began */
export function nudgesWanted(R, over, secs) {
  return R.every((r, i) => i === 0 || r.cur !== "nudge" || R[i - 1].cur === "nudge" || R.some((q) => q.t <= r.t && q.t >= r.t - secs && q.social > over));
}

/** cumulative dog heading change in radians over rows where pred holds */
export function turning(rows, pred) {
  const R = rows.map(row);
  let s = 0;
  for (let i = 1; i < R.length; i++) {
    if (!pred(R[i])) continue;
    let d = R[i].dogYaw - R[i - 1].dogYaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    s += Math.abs(d);
  }
  return s;
}

export const SCENARIOS = [
  {
    name: "fetch-roundtrip", seed: 1, seconds: 45,
    actions: [{ at: 2, js: "h.throwBall();" }],
    shots: [{ at: 44, path: "fetch-roundtrip.png", js: sideShot }],
    expect: [
      { label: "the dog picks the ball up", check: (R) => R.some((r) => r.held === 1) },
      { label: "the ball comes back within 1.5 m of the human", check: (R) => { const i = R.findIndex((r) => r.held === 1); return i >= 0 && R.slice(i).some((r) => r.held === 0 && r.cur === "fetch" && dist(r.ballX, r.ballZ, r.humX, r.humZ) < 1.5); } },
    ],
  },
  {
    // the footfalls against the gait tables (roadmap step 9): two chases and a stroll, each leg's
    // stance and the gait mix read 30 times a second, judged once a gait has held half a second.
    // Trot pairs the diagonals (LF with RH, RF with LH); the walk keeps each foot down about 64
    // percent of the stride (duty 0.64, the table). Seeds 1 to 6, measured 2026-12-06: trot 39 to
    // 516 settled frames, 94 to 99 percent diagonal; walk 19 to 58 frames, down 0.63 to 0.66
    name: "gait-footfalls", seed: 1, seconds: 60,
    actions: [{ at: 2, js: "h.throwBall();" }, { at: 16, js: "h.throwBall();" }, { at: 30, js: "h.startTask('stroll', {}, 'scenario: stroll');" }],
    probes: [{ every: 1 / 30, js: "[h.dog.standing ? 1 : 0, h.dog.legs.map((l) => (l.stance ? 1 : 0)).join(''), h.dog.gaitW.map((w) => Math.round(w * 100) / 100), Math.round(h.dog.v * 100) / 100]" }],
    expect: [
      { label: "trotting, once settled, the diagonal pairs are down and up together on 90 percent of frames", check: (R, rows, probes) => { const f = gaitFrames(probes, 2, 0.2); return f.length >= 30 && f.filter(([, c]) => c[0] === c[3] && c[1] === c[2]).length / f.length >= 0.9; } },
      { label: "walking, each foot is down 55 to 75 percent of the time", check: (R, rows, probes) => { const f = gaitFrames(probes, 0, 0.05); if (f.length < 15) return false; const down = f.reduce((a, [, c]) => a + [...c].filter((x) => x === "1").length, 0) / (4 * f.length); return down > 0.55 && down < 0.75; } },
    ],
  },
  {
    // handoff known issue 1: the human walks off while the dog brings the ball back
    name: "fetch-walkoff", seed: 2, seconds: 60, issue: 1,
    actions: [
      { at: 2, js: "h.throwBall();" },
      { when: "h.ball().held", js: "const H = h.HUM.pos; const to = h.V3(H.x > 0 ? H.x - 7 : H.x + 7, 0, H.z > 0 ? H.z - 4 : H.z + 4); h.startTask('wander', { to }, 'scenario: walk off');" },
    ],
    shots: [{ at: 30, path: "fetch-walkoff-30s.png", js: sideShot }, { at: 59, path: "fetch-walkoff.png", js: sideShot }],
    expect: [
      { label: "the dog picks the ball up", check: (R) => R.some((r) => r.held === 1) },
      { label: "the ball reaches the human within 20 s of the walk off", check: (R) => { const i = R.findIndex((r) => r.held === 1); if (i < 0) return false; const end = R[i].t + 20; return R.slice(i).some((r) => r.t <= end && r.held === 0 && dist(r.ballX, r.ballZ, r.humX, r.humZ) < 1.5); } },
      // the walk off only, the 20 s after the pick up: later in the run he may pet it, sit or take a call
      // while the dog keeps offering the ball, slow turns that summed past 4 pi over 40 s (step 8a, measured)
      { label: "the dog does not circle while it holds the ball on the walk off (turning under 4 pi near the human)", check: (R, rows) => { const i = R.findIndex((r) => r.held === 1); if (i < 0) return false; const end = R[i].t + 20; return turning(rows, (r) => r.t <= end && r.held === 1 && dist(r.dogX, r.dogZ, r.humX, r.humZ) < 3 && r.dogV < 0.6) < 4 * Math.PI; } },
    ],
  },
  {
    // the organic layer off: the older vision range (1 + speed times the size range) and no memory drift; a long
    // throw, since a rolling ball is seen to 16.2 m by the organic rule and to 43 m by this one (computed)
    name: "fetch-classic", seed: 1, seconds: 45,
    actions: [{ at: 0, js: "h.TUNE.v['L.organic'] = 0;" }, { at: 2, js: place("dog", -6, 10, 2.48) + " h.throwBall(h.V3(13, 0, -14));" }],
    probes: [{ every: 0.5, js: "[h.brain.cur, h.percepts.ball ? +h.percepts.ball.vis : -1]" }],
    expect: [{ label: "the dog picks the ball up", check: (R) => R.some((r) => r.held === 1) }],
  },
  {
    // the ball vanishes in flight to a far corner: the dog runs to where it last saw it, searches, gives up
    // and forgets it (a still ball is seen to 10.8 m by day, computed; the corner is further)
    name: "fetch-lost", seed: 1, seconds: 50,
    actions: [
      { at: 2, js: "h.throwBall();" },
      { when: "h.time() > 2 && h.percepts.ball && h.percepts.ball.vis && !h.ball().held && !h.ball().humanHeld && Math.hypot(h.ball().rb.linvel().x, h.ball().rb.linvel().z) > 2", js: "const b = h.ball(); b.rb.setTranslation({ x: -14, y: 2, z: -14 }, true); b.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); h.brain.pending = null; h.brain.setGoal('fetch', 30); h.brain.set('fetch', 'scenario: the throw');" },
    ],
    probes: [{ every: 0.5, js: "[h.brain.cur, h.brain.sub || '', h.percepts.ball ? (h.percepts.ball.seen > -1e8 ? 1 : 0) : -1]" }],
    expect: [{ label: "the dog gives up its search and forgets the ball", check: (R, rows, probes) => { const i = probes.findIndex(([, p]) => p[2] === 1); return i >= 0 && probes.slice(i).some(([, p]) => p[2] === 0); } }],
  },
  {
    // handoff known issue 3: the dog stands in the human's path
    name: "parked-in-path", seed: 3, seconds: 40, issue: 3,
    actions: [
      { at: 0, js: place("human", 0, -4, 0) + place("dog", 0, 0, Math.PI) },
      { at: 0.5, js: "h.startTask('wander', { to: h.V3(0, 0, 4) }, 'scenario: walk through the dog');" },
    ],
    shots: [{ at: 8, path: "parked-in-path-8s.png", js: sideShot }, { at: 20, path: "parked-in-path.png", js: sideShot }],
    expect: [
      { label: "the human reaches the far side (z > 3.2) within 15 s", check: (R) => R.some((r) => r.t < 15.5 && r.humZ > 3.2) },
      // the scripted walk only: a wander he starts himself later may begin with his stand up from a pet (held in place)
      { label: "human stall under 2 s on the walk through", check: (R, rows) => stallSeconds(rows, "human", (r) => r.task === "wander" && r.t < 15.5) < 2 },
    ],
  },
  {
    // issue 3, head on: the human calls the dog, then walks through where it stands
    name: "corridor-pass", seed: 4, seconds: 45, issue: 3,
    actions: [
      { at: 0, js: place("human", -3, 0, Math.PI / 2) + place("dog", 3, 0, -Math.PI / 2) },
      { at: 0.5, js: "h.startTask('call', {}, 'scenario: call');" },
      { at: 6, js: "const H = h.HUM.pos, D = h.dog.pos; const dx = D.x - H.x, dz = D.z - H.z, l = Math.hypot(dx, dz) || 1; h.startTask('wander', { to: h.V3(H.x + dx / l * 6, 0, H.z + dz / l * 6) }, 'scenario: walk through');" },
    ],
    shots: [{ at: 9, path: "corridor-pass-9s.png", js: sideShot }, { at: 25, path: "corridor-pass.png", js: sideShot }],
    expect: [
      // the scripted walk only, up to his first other task: a wander he starts himself later begins
      // with his stand up, held in place (owner seeds 2 and 3 after step 8b, the dog 3 m and 13 m off)
      { label: "human stall under 2 s while walking", check: (R, rows) => { const end = R.find((r) => r.t > 6.5 && r.task !== "wander")?.t ?? Infinity; return stallSeconds(rows, "human", (r) => r.task === "wander" && r.t > 6 && r.t < end) < 2; } },
    ],
  },
  {
    name: "crouch-greeting", seed: 5, seconds: 30,
    actions: [{ at: 0, js: place("human", 0, -3, 0) + place("dog", 0, 1.5, Math.PI) }, { at: 0.5, js: "h.startTask('pet', { crouch: true }, 'scenario: crouch');" }],
    shots: [{ at: 12, path: "crouch-greeting.png", js: sideShot }],
    expect: [{ label: "the human ends up within 1.2 m of the dog", check: (R) => R.some((r) => dist(r.dogX, r.dogZ, r.humX, r.humZ) < 1.2) }],
  },
  {
    name: "reunion-errand", seed: 6, seconds: 150,
    actions: [{ at: 0.5, js: "h.startTask('errand', { hours: 2 }, 'scenario: errand');" }],
    probes: [{ every: 1, js: "[h.brain.reunionI || 0, h.HUM.away ? 1 : 0]" }],
    shots: [{ at: 60, path: "reunion-errand-waiting.png", js: "h.setCam(1); const D = h.dog.pos; h.controls.target.set(D.x, 0.4, D.z); h.camera.position.set(D.x + 3.5, 2, D.z + 3.5); h.controls.update();" }],
    expect: [
      { label: "the dog waits at the door while he is away", check: (R) => R.some((r) => r.cur === "waitdoor") },
      { label: "the dog greets him on return", check: (R) => R.some((r) => r.cur === "greet" && r.task === "errand") },
    ],
  },
  {
    // the squirrel lays a ground trail to its tree. After the chase the dog chooses for itself, so
    // once the squirrel is gone the scenario starts a fresh sniff search (dropping the choice the
    // chase's end had queued) and holds the next squirrel off: a decide counts only after that, on
    // this trail. A chase stops the body about 0.75 m short of the trail; before the dog smelled
    // at its nose the search found it on 1 of 6 seeds, 5 of 6 after (agents-views 0.2.10; seeds 2,
    // 3, 5, 8, 13, 21, measured; seed 8 fails on the old yard)
    name: "scent-trail", seed: 8, seconds: 60,
    actions: [{ at: 1, js: "h.spawnSquirrel && h.spawnSquirrel();" }, { when: "h.time() > 5 && h.squirrel.state === 'gone'", js: "window.__trail = 1; h.brain.sn = null; h.brain.pending = null; h.squirrel.next = 1e9; h.brain.set('sniff', 'scenario: the trail');" }],
    probes: [{ every: 0.5, js: "window.__trail ? (h.brain.sn ? h.brain.sn.mode : '') : 'before'" }],
    expect: [{ label: "started on the squirrel's trail after the chase: the sniff search reaches its decide phase", check: (R, rows, probes) => probes.some(([, m]) => m === "decide") }],
  },
  {
    // a search in the air plume: from 3 s a 30 s goal holds the dog to sniffing with no trail to follow, so the tracker casts
    // crosswind and surges upwind on whiffs from the bowl and the human. Probes the tracker's mode and
    // the last whiff's time, so the sniff clock, the whiff test and the tracking all show in the golden
    // (step 7d of moving the yard onto the libraries)
    name: "plume-search", seed: 5, seconds: 40,
    actions: [{ at: 3, js: "h.brain.sn = null; h.brain.pending = null; h.brain.setGoal('sniff', 30); h.brain.set('sniff', 'scenario: the plume');" }],
    probes: [{ every: 0.25, js: "[h.brain.cur, h.brain.sn ? h.brain.sn.mode : '']" }],
    expect: [
      { label: "the search surges upwind on a whiff", check: (R, rows, probes) => probes.some(([, p]) => p[1] === "surge") },
      { label: "and casts crosswind when the scent is lost", check: (R, rows, probes) => probes.some(([, p]) => p[1] === "cast") },
    ],
  },
  {
    // the first squirrel comes at 25 s in every run, mid walk, and a chase with the way back costs
    // 12 to 18 s of the 55 s walk (seeds 2, 3, 9, 21, measured); this scenario measures following, so
    // the squirrel is held off until the walk is over (scenarios/README.md, findings)
    name: "stroll-follow", seed: 9, seconds: 110,
    actions: [{ at: 0, js: "h.squirrel.next = 70;" }, { at: 0.5, js: "h.startTask('stroll', {}, 'scenario: stroll');" }],
    shots: [{ at: 40, path: "stroll-follow.png", js: sideShot }],
    expect: [{ label: "with the squirrel held off: the dog stays within 3 m for 80 percent of the walk", check: (R) => { const w = R.filter((r) => r.task === "stroll"); return w.length > 0 && w.filter((r) => dist(r.dogX, r.dogZ, r.humX, r.humZ) < 3).length / w.length >= 0.8; } }],
  },
  {
    // the same walk with the squirrel left alone: the dog chases it on every seed, and a chase of
    // 12.5 s (seed 9, measured) alone takes the share under 80 percent (79 percent, 91 outside the
    // chase), so this measures the way back: following outside chases, and back within 3 m soon after
    name: "stroll-squirrel", seed: 9, seconds: 110,
    actions: [{ at: 0.5, js: "h.startTask('stroll', {}, 'scenario: stroll');" }],
    expect: [
      { label: "with the squirrel free: outside chases the dog stays within 3 m for 80 percent of the walk", check: (R) => { const w = R.filter((r) => r.task === "stroll" && r.cur !== "chase"); return w.length > 0 && w.filter((r) => dist(r.dogX, r.dogZ, r.humX, r.humZ) < 3).length / w.length >= 0.8; } },
      { label: "the dog chases on the walk and after each chase is back within 3 m inside 6 s", check: (R) => backAfterChase(R, 6) },
    ],
  },
  {
    // a posed dog's feet slide to the posed spots and stay planted (roadmap step 9: the gait
    // library would step them one by one, a print and a scent mark each): sit then down on cue,
    // stance and the pose read 30 times a second
    name: "pose-feet", seed: 10, seconds: 25,
    actions: [{ at: 0, js: place("human", 0, -1.5, 0) + place("dog", 0, 0.5, Math.PI) }, { at: 1, js: "h.brain.cue('sit');" }, { at: 5, js: "h.brain.cue('sit');" }, { at: 10, js: "h.brain.cue('down');" }],
    probes: [{ every: 1 / 30, js: "[h.dog.standing ? 1 : 0, h.dog.legs.map((l) => (l.stance ? 1 : 0)).join(''), Math.round((h.dog.posture.sit + h.dog.posture.down + h.dog.posture.bow + h.dog.posture.reach) * 100) / 100]" }],
    expect: [
      { label: "the dog holds a pose standing for a second or more", check: (R, rows, probes) => probes.filter(([, p]) => p[0] && p[2] > 0.5).length >= 30 },
      { label: "standing posed, all four feet stay down (from 1 s, after the feet settle from the placing)", check: (R, rows, probes) => probes.slice(30).every(([, p]) => !(p[0] && p[2] > 0.05) || p[1] === "1111") },
    ],
  },
  {
    name: "repeat-cue", seed: 10, seconds: 25,
    actions: [{ at: 0, js: place("human", 0, -1.5, 0) + place("dog", 0, 0.5, Math.PI) }, { at: 1, js: "h.brain.cue('sit');" }, { at: 5, js: "h.brain.cue('sit');" }, { at: 10, js: "h.brain.cue('down');" }],
    shots: [{ at: 8, path: "repeat-cue-sit.png", js: sideShot }, { at: 14, path: "repeat-cue-down.png", js: sideShot }],
    expect: [{ label: "the dog obeys or refuses each cue (obey or confused appears)", check: (R) => R.some((r) => r.cur === "obey" || r.cur === "confused") }],
  },
  {
    // the nudge needs a dog that wants company (social drive over 0.55, brain.js); the drive starts
    // at 0.40, rises 0.0032 per s apart from him at tempo 1 (0.32 per 100 s, computed) and falls
    // 0.01 per s within 1.8 m of him, so a dog kept beside him never gets there: the scenario sets it
    name: "phone-nudge", seed: 11, seconds: 50,
    actions: [{ at: 0, js: place("human", 0, -1.5, 0) + place("dog", 0, 1.5, Math.PI) + " h.brain.d.social = 0.8;" }, { at: 0.5, js: "h.startTask('phone', { dur: 45 }, 'scenario: phone');" }],
    shots: [{ at: 30, path: "phone-nudge.png", js: sideShot }],
    expect: [{ label: "with social drive set to 0.8: the dog nudges while he is on the phone", check: (R) => R.some((r) => r.cur === "nudge") }],
  },
  {
    // the natural case: no drive setting, the call starts after 80 s of the dog's own day. He pets
    // the dog for 19 s early on, so its social drive is 0.31 at the call and 0.44 at most by the end
    // (seed 11, measured), under the 0.55 a nudge needs: a content dog leaves him to his call
    name: "phone-nudge-late", seed: 11, seconds: 130,
    actions: [{ at: 80, js: "h.startTask('phone', { dur: 45 }, 'scenario: phone');" }],
    expect: [{ label: "with no setting, a call after 80 s: the dog nudges only when it wants company (social over 0.55 in the 3 s before)", check: (R) => nudgesWanted(R, 0.55, 3) }],
  },
  {
    // a nap through the whole stage machine: high sleep pressure sends the dog to lie down, and it goes
    // onset, NREM, REM; in its first REM the pressure is set low and the dog gets up, by a brief wake
    // that finds it rested or by choosing something else (seed 13: chase in the owner build, playbow in
    // the public one, measured).
    name: "nap", seed: 13, seconds: 150,
    actions: [
      { at: 0, js: place("dog", 0, 0, 0) + " h.brain.Sp = 0.98; h.brain.d.play = 0; h.brain.d.curiosity = 0; h.brain.d.social = 0;" },
      { when: "h.brain.stage === 'rem'", js: "h.brain.Sp = 0.05;" },
    ],
    probes: [{ every: 0.25, js: "[h.brain.stage, Math.round(h.brain.Sp * 1e4) / 1e4, h.brain.cur]" }],
    expect: [
      { label: "the dog lies down and goes through onset, nrem and rem", check: (R, rows, probes) => ["onset", "nrem", "rem"].every((s) => probes.some(([, p]) => p[0] === s)) },
      { label: "with the pressure low the dog gets up", check: (R, rows, probes) => probes.some(([, p]) => p[1] < 0.1 && p[0] === "awake" && p[2] !== "sleep") },
    ],
  },
  {
    // the same nap left alone: cycles of NREM and REM with brief wakes between, until a sound or the
    // chooser gets the dog up
    name: "nap-long", seed: 13, seconds: 100,
    actions: [{ at: 0, js: place("dog", 0, 0, 0) + " h.brain.Sp = 0.98; h.brain.d.play = 0; h.brain.d.curiosity = 0; h.brain.d.social = 0;" }],
    probes: [{ every: 0.25, js: "[h.brain.stage, Math.round(h.brain.Sp * 1e4) / 1e4, h.brain.cur]" }],
    expect: [{ label: "the dog sleeps through at least two rem stages", check: (R, rows, probes) => probes.filter(([, p], i) => p[0] === "rem" && probes[i - 1]?.[1][0] !== "rem").length >= 2 }],
  },
  {
    // L.sleep switched off while the dog walks to its spot and on again once it lies down there: it never
    // lay down in the stage machine, so it stays in the walk stage and its sleep pressure keeps rising
    name: "nap-toggle", seed: 13, seconds: 40,
    actions: [
      { at: 0, js: place("dog", 0, 0, 0) + " h.brain.Sp = 0.98; h.brain.d.play = 0; h.brain.d.curiosity = 0; h.brain.d.social = 0;" },
      { when: "h.brain.cur === 'sleep' && h.brain.sub === 'goto'", js: "h.TUNE.v['L.sleep'] = 0;" },
      { when: "h.brain.sub === 'down'", js: "h.TUNE.v['L.sleep'] = 1; window.__back = h.brain.Sp;" },
    ],
    probes: [{ every: 0.25, js: "[h.brain.stage, Math.round(h.brain.Sp * 1e4) / 1e4, h.brain.cur, window.__back ?? -1]" }],
    expect: [{ label: "back on, lying at its spot: still the walk stage and the pressure rises", check: (R, rows, probes) => { const on = probes.filter(([, p]) => p[3] >= 0 && p[2] === "sleep"); return on.length > 8 && on.every(([, p]) => p[0] === "goto") && on.at(-1)[1][1] > on[0][1][1]; } }],
  },
  {
    // the chooser with a reactive, independent dog: personality scales the latency mean and the
    // commitment bonus. Probes hold the act, how it was chosen, the next look and any pending switch
    name: "choice-herder", seed: 14, seconds: 45,
    actions: [
      { at: 0, js: place("human", 0, -3, 0) + place("dog", 0, 1, Math.PI) + " h.TUNE.v['P.reactivity'] = 1.4; h.TUNE.v['P.independence'] = 1.5; h.brain.d.play = 0.7;" },
      { at: 6, js: "h.throwBall();" },
    ],
    probes: [{ every: 0.25, js: "[h.brain.cur, h.brain.whyKind ?? '', Math.round(h.brain.dwell * 1e4) / 1e4, h.brain.pending ? h.brain.pending.b : '']" }],
    expect: [{ label: "the dog takes at least three acts and some are chosen by the sample", check: (R, rows, probes) => new Set(probes.map(([, p]) => p[0])).size >= 3 && probes.some(([, p]) => p[1] === "top" || p[1] === "sampled") }],
  },
  {
    // sampling off (argmax with hysteresis), noise on: the yard draws the act's line before its dwell
    name: "choice-argmax", seed: 15, seconds: 45,
    actions: [{ at: 0, js: place("human", 0, -3, 0) + place("dog", 0, 1, Math.PI) + " h.TUNE.v['L.sample'] = 0; h.brain.d.play = 0.7; h.brain.d.curiosity = 0.8;" }],
    probes: [{ every: 0.25, js: "[h.brain.cur, h.brain.whyKind ?? '', Math.round(h.brain.dwell * 1e4) / 1e4, h.brain.pending ? h.brain.pending.b : '']" }],
    expect: [{ label: "with sampling off the dog switches acts and none is a sampled pick", check: (R, rows, probes) => new Set(probes.map(([, p]) => p[0])).size >= 2 && !probes.some(([, p]) => p[1] === "sampled") }],
  },
  {
    // noise off: no latencies, and a switch outside the sample holds a fixed 6 s dwell
    name: "choice-quiet", seed: 16, seconds: 45,
    actions: [{ at: 0, js: place("human", 0, -3, 0) + place("dog", 0, 1, Math.PI) + " h.TUNE.v['L.noise'] = 0; h.brain.d.play = 0.7; h.brain.d.curiosity = 0.8;" }],
    probes: [{ every: 0.25, js: "[h.brain.cur, h.brain.whyKind ?? '', Math.round(h.brain.dwell * 1e4) / 1e4, h.brain.pending ? h.brain.pending.b : '']" }],
    expect: [{ label: "with noise off the dog still switches acts", check: (R, rows, probes) => new Set(probes.map(([, p]) => p[0])).size >= 2 }],
  },
  {
    // cue learning: a cue, a treat 2.5 s later, five times, with a new word among them. Probes hold
    // the act, the trial's action, the sit row's value, its associability and the sit offer
    name: "cue-train", seed: 17, seconds: 40,
    actions: [
      { at: 0, js: place("human", 0, -1.5, 0) + place("dog", 0, 0.5, Math.PI) },
      ...[1, 7, 13, 25, 31].map((t, i) => ({ at: t, js: `h.brain.cue('${i === 3 ? "twirl" : "sit"}');` })),
      { at: 19, js: "h.brain.cue('down');" },
      ...[3.5, 9.5, 15.5, 21.5, 27.5, 33.5].map((t) => ({ at: t, js: "h.brain.reward(1, 'treat');" })),
    ],
    probes: [{ every: 0.25, js: "[h.brain.cur, h.brain.trial ? h.brain.trial.action : '', ...[h.brain.V('sit', 'sit'), h.brain.al.sit, h.brain.offer.sit, h.brain.V('twirl', 'spin')].map((x) => Math.round(x * 1e6) / 1e6)]" }],
    expect: [{ label: "the dog obeys a cue and the sit row's value ends above its start", check: (R, rows, probes) => probes.some(([, p]) => p[0] === "obey") && probes.at(-1)[1][2] > probes[0][1][2] }],
  },
  {
    // told off after a cue: inhibition on the act it did (the largest in the down row), and the appeasement set
    name: "cue-punish", seed: 18, seconds: 40,
    actions: [
      { at: 0, js: place("human", 0, -1.5, 0) + place("dog", 0, 0.5, Math.PI) },
      ...[1, 8, 15, 22].map((t) => ({ at: t, js: "h.brain.cue('down');" })),
      { at: 3, js: "h.brain.reward(-1, 'no');" },
      { at: 10, js: "h.brain.reward(-1, 'scold');" },
      { at: 17.5, js: "h.brain.reward(1, 'treat');" },
      { at: 24.5, js: "h.brain.reward(-0.5, 'no');" },
    ],
    probes: [{ every: 0.25, js: "[h.brain.cur, h.brain.trial ? h.brain.trial.action : '', ...[h.brain.V('down', 'down'), Math.max(...Object.values(h.brain.N.down)), h.brain.al.down, h.brain.offer.down].map((x) => Math.round(x * 1e6) / 1e6)]" }],
    expect: [{ label: "a scolding leaves inhibition on some act and the dog appeases", check: (R, rows, probes) => probes.some(([, p]) => p[0] === "appease") && probes.some(([, p]) => p[3] > 0) }],
  },
  {
    // the learning layer off: the canned rule moves the cue row on reward
    name: "cue-canned", seed: 19, seconds: 30,
    actions: [
      { at: 0, js: place("human", 0, -1.5, 0) + place("dog", 0, 0.5, Math.PI) + " h.TUNE.v['L.learn'] = 0;" },
      ...[1, 7, 13].map((t) => ({ at: t, js: "h.brain.cue('sit');" })),
      { at: 19, js: "h.brain.cue('roll');" },
      ...[3.5, 9.5, 15.5, 21.5].map((t) => ({ at: t, js: "h.brain.reward(1, 'treat');" })),
    ],
    probes: [{ every: 0.25, js: "[h.brain.cur, h.brain.trial ? h.brain.trial.action : '', ...[h.brain.W.sit.sit, h.brain.W.roll ? h.brain.W.roll.spin : -1].map((x) => Math.round(x * 1e6) / 1e6)]" }],
    expect: [{ label: "with learning off a rewarded cue still moves its row", check: (R, rows, probes) => probes.at(-1)[1][2] !== probes[0][1][2] }],
  },
  {
    // noise off: no latency before the act
    name: "cue-quiet", seed: 20, seconds: 25,
    actions: [
      { at: 0, js: place("human", 0, -1.5, 0) + place("dog", 0, 0.5, Math.PI) + " h.TUNE.v['L.noise'] = 0;" },
      ...[1, 6, 11, 16].map((t, i) => ({ at: t, js: `h.brain.cue('${["sit", "down", "paw", "sit"][i]}');` })),
      ...[3.5, 8.5].map((t) => ({ at: t, js: "h.brain.reward(1, 'treat');" })),
    ],
    probes: [{ every: 0.25, js: "[h.brain.cur, h.brain.trial ? h.brain.trial.action : '', h.brain.pending ? h.brain.pending.b : '', Math.round(h.brain.V('sit', 'sit') * 1e6) / 1e6]" }],
    expect: [{ label: "with noise off the dog answers cues (obey or confused)", check: (R, rows, probes) => probes.some(([, p]) => p[0] === "obey" || p[0] === "confused") }],
  },
  {
    // the memory stream and a cortex goal without a model: memories added, ranked, one forgotten, all
    // erased; the importance sum reset as when the cortex starts thinking; two goals that expire
    name: "memory-goal", seed: 21, seconds: 40,
    actions: [
      { at: 0, js: place("human", 0, -3, 0) + place("dog", 0, 1, Math.PI) },
      { at: 1, js: "h.brain.remember('a red ball under the bench', 2);" },
      { at: 2, js: "h.brain.setGoal('explore', 10);" },
      { at: 4, js: "h.brain.reward(1, 'treat');" },
      { at: 6, js: "h.brain.remember('the gate creaked', 4);" },
      { at: 8, js: "h.brain.forgetMemory(h.brain.mem[1]);" },
      { at: 14, js: "h.brain.setGoal('sniff', 8);" },
      { at: 20, js: "h.brain.reflected();" },
      { at: 25, js: "h.brain.forgetAll(); h.brain.remember('after the wipe', 1);" },
    ],
    probes: [{ every: 0.25, js: "[h.brain.cur, h.brain.mem.length, h.brain.mem[0] ? h.brain.mem[0].txt : '', Math.round(h.brain.imp * 1e6) / 1e6, h.brain.goalNow() ? h.brain.goalNow().b : '', h.brain.recall(['ball', 'gate'], 2).map((x) => x.m.txt + ':' + x.s.toFixed(6)).join('|'), Math.round(h.brain.util.explore * 1e6) / 1e6, Math.round(h.brain.util.sniff * 1e6) / 1e6]" }],
    expect: [
      { label: "a cortex goal holds, then expires", check: (R, rows, probes) => probes.some(([, p]) => p[4] === "explore") && probes.some(([, p]) => p[4] === "sniff") && probes.at(-1)[1][4] === "" },
      { label: "forgetting drops a memory, and right after erasing only the memory added after is left", check: (R, rows, probes) => probes.some(([, p], i) => i > 0 && p[1] < probes[i - 1][1][1] && p[1] > 0) && probes.some(([, p]) => p[1] === 1 && p[2] === "after the wipe") },
      { label: "the importance sum resets when the cortex would think", check: (R, rows, probes) => probes.some(([, p], i) => i > 0 && p[3] === 0 && probes[i - 1][1][3] > 0) },
    ],
  },
  {
    // attention: the eye's saliency picks a fixation; the probes hold what it looked at, the winning cell and
    // how many directions are inhibited. The winning cell's value is left out: it moves in the third decimal
    // between a Mac's GPU and CI's SwiftShader (1.3797 and 1.3768, measured 2026-12-04) while the rows match. A ball thrown and the squirrel give it things to find
    name: "attention", seed: 23, seconds: 40,
    actions: [
      { at: 0, js: place("human", 0, -3, 0) + place("dog", 0, 1, Math.PI) },
      { at: 4, js: "h.throwBall();" },
      { at: 15, js: "h.spawnSquirrel && h.spawnSquirrel();" },
    ],
    probes: [{ every: 0.25, js: "[h.attention.label || '', h.attention.focusId || '', h.attention.ior.length, (() => { const m = h.attention.map; let bi = -1, bv = 0; for (let i = 0; i < m.length; i++) if (m[i] > bv) { bv = m[i]; bi = i; } return bi; })()]" }],
    expect: [{ label: "the dog fixates at least three different things", check: (R, rows, probes) => new Set(probes.map(([, p]) => p[0]).filter(Boolean)).size >= 3 }],
  },
  {
    name: "bench-sit", seed: 12, seconds: 40,
    actions: [{ at: 0.5, js: "h.startTask('sit', { dur: 60 }, 'scenario: bench');" }],
    shots: [{ at: 30, path: "bench-sit.png", js: "h.setCam(1); const H = h.HUM.pos; h.controls.target.set(H.x, 0.7, H.z); h.camera.position.set(H.x + 1.5, 1.6, H.z + 3.2); h.controls.update();" }],
    expect: [
      { label: "the human sits facing out (yaw within 0.3 rad of pi)", check: (R) => R.some((r) => r.task === "sit" && Math.abs(Math.atan2(Math.sin(Math.PI - r.humYaw), Math.cos(Math.PI - r.humYaw))) < 0.3 && r.humV < 0.05 && r.t > 15) },
      // a 60 s sit outlasts the run: nothing the dog does (bringing the ball) stands him up
      { label: "he stays on the bench for the whole run", check: (R) => R.filter((r) => r.t > 1).every((r) => r.task === "sit") },
    ],
  },
];
