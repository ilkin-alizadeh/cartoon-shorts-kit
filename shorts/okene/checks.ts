// The Air Pocket · CHECKS WITHOUT RENDERING, the whole short (f0-1061): format, the camera over all 13 shots, every contact and clearance per set,
// the face light (rule 3) and the shiver (rule 5) for every frame Harrison is on.
//   npx esbuild shorts/okene/checks.ts --bundle --platform=node --outfile=out/okene_checks.cjs --log-level=error && node out/okene_checks.cjs
// Exit code 0 = all PASS, 1 = something FAILS. It only reports: fix the numbers in layout.ts / places.ts / acting.ts and run it again.
import * as THREE from "three";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, airTo, type P3, type Surface, type Touch, type Planted, type Clear } from "../../checkers/contacts";
import { solvePose, DIM, type Pose3, type V3 } from "../../kit/character/skeleton";
import { FRAMES, FPS, WIDTH, HEIGHT, D_SCALE, ROOM, COUNTER, VANITY, TOILET, DOOR, CLOCK, LAMP, CRATE_TOP, POCKET_M, WATER_Y, MATTRESS, mattressBob, type Box } from "./layout";
import { harrisonPose, harrisonDoorPose, harrisonBellPose, crewAPose, crewBPose, washDiverPose, HAND_R, GRAB, toD, toM, fD, fM, faceLight, headOffCamera, ACTORS } from "./acting";
import { camAt, shotAt, CUTS, SWEEPS, SHOTS, CORR, CDOOR, BELL, corrTilt, doorOpen, type SetId } from "./places";
import { BEHIND_LAMP, CORR_LAMPS } from "./corridor";
import { BELL_LAMP } from "./bell";

// ---------- spaces: every set's characters' group is scaled D_SCALE; washroom stands on the crate top; the corridor group tilts with the room ----------
const rotX = (p: P3, a: number): P3 => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
/** camera position in the set's own metres (the corridor: in the tilting room) */
const camLocal = (set: SetId, F: number): P3 => { const p = camAt(F).pos as P3; return set === "corridor" ? rotX(p, -corrTilt(F)) : p; };
const camD = (set: SetId, F: number): V3 => { const c = camLocal(set, F); return set === "washroom" ? toD(c) : fD(c); };
const M_ = (set: SetId, p: V3 | THREE.Vector3): P3 => (set === "washroom" ? toM(p) : fM(p));
const joints = (set: SetId, pose: Pose3, F: number) => { const c = camD(set, F);
  return solvePose(pose, new THREE.Vector3(c[0] - pose.hips[0], c[1] - pose.hips[1] - 1.5, c[2] - pose.hips[2]).normalize()); };
const HEAD_R = (DIM.headR + DIM.inkHead) * D_SCALE, TORSO_R = DIM.rmax * D_SCALE;
const headM = (set: SetId, pose: (f: number) => Pose3) => (F: number): P3 => M_(set, joints(set, pose(F), F).head);
/** torso as a column of balls from the hem to the chin (m) */
const torsoAir = (set: SetId, pose: (f: number) => Pose3, s: Surface) => (F: number) => { const p = pose(F), j = joints(set, p, F); let w = Infinity;
  for (let t = 0; t <= 1; t += 0.125) w = Math.min(w, airTo(s, M_(set, j.spine(t * DIM.chin / DIM.spineLen).p), TORSO_R)); return w; };
/** signed distance to a box (m): + outside, − inside */
const box = (b: Box, grow = 0): Surface => (p) => { const q = [0, 1, 2].map((i) => Math.abs(p[i] - b.c[i]) - b.s[i] / 2 - grow);
  const o = Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)); return o + Math.min(Math.max(q[0], q[1], q[2]), 0); };
const ball = (c: P3, r: number): Surface => (p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
const sp = (a: number, b: number) => ({ from: a, to: b });

// ======================= FORMAT (rule 2) =======================
const fmt = WIDTH === 1080 && HEIGHT === 1920 && FPS === 30 && FRAMES === 1062;
const fmtLine = `FORMAT composition ${WIDTH}x${HEIGHT} at ${FPS} fps, ${FRAMES} f = ${(FRAMES / FPS).toFixed(2)} s (= 1080x1920 at 30, the voice's 35.40 s) → ${fmt ? "PASS" : "FAIL"} · tests render with --scale=0.5 = 540x960 (rule 1)`;
const pocket = Math.abs(POCKET_M - 1.2192) < 0.02, pocketLine = `POCKET air pocket ${(POCKET_M * 100).toFixed(1)} cm (4 ft = 121.9 cm ± 2) → ${pocket ? "PASS" : "FAIL"}`;
const castOk = ACTORS.every((a) => shotsOf(a.set).some(([f0, f1]) => f0 <= a.span[1] && f1 >= a.span[0]));
function shotsOf(set: SetId) { return SHOTS.map((s, i) => [s.f0, (SHOTS[i + 1]?.f0 ?? FRAMES) - 1, s.set] as [number, number, SetId]).filter((s) => s[2] === set).map(([a, b]) => [a, b] as [number, number]); }
const castLine = `CAST every actor is on screen in its set at least once → ${castOk ? "PASS" : "FAIL"}`;

// ======================= CAMERA: the whole short, 12 cuts, one whip =======================
const cam = checkCamera({ frames: FRAMES - 1, height: HEIGHT, shot: (F) => camAt(F), cuts: CUTS, sweeps: SWEEPS, limits: { maxCuts: 12 } });

// ======================= CONTACTS and CLEARANCE (rule 4) =======================
const touches: Touch[] = [], feet: Planted[] = [], clear: Clear[] = [];
// --- washroom: Harrison (f304-1029) ---
{ const S: SetId = "washroom", P = harrisonPose, H = headM(S, P), T = (s: Surface) => torsoAir(S, P, s), W = sp(304, 1029);
  const roomIn: Surface = (p) => Math.min(p[0] - ROOM.x0, ROOM.x1 - p[0], p[1] - ROOM.y0, ROOM.y1 - p[1], p[2] - ROOM.z0, ROOM.z1 - p[2]);
  const doorBox: Box = { c: [DOOR.x + 0.06, (DOOR.y0 + DOOR.y1) / 2, (DOOR.z0 + DOOR.z1) / 2], s: [0.25, DOOR.y1 - DOOR.y0, DOOR.z1 - DOOR.z0] };
  const clockBox: Box = { c: [CLOCK.x, CLOCK.y, ROOM.z0 + 0.03], s: [2 * CLOCK.r, 2 * CLOCK.r, 0.06] }, lampBox: Box = { c: [...LAMP.pos] as P3, s: [0.2, 0.3, 0.16] };
  const mattressAt = (F: number): Surface => box({ c: [MATTRESS.c[0], MATTRESS.c[1] + mattressBob(F), MATTRESS.c[2]], s: MATTRESS.s });
  touches.push({ ...W, name: "washroom · left hand under the sink counter", point: (F) => M_(S, joints(S, P(F), F).handL), radius: HAND_R, surface: box(COUNTER) },
    { ...sp(304, 957), name: "washroom · right hand on the floating mattress (until it shoots out, f958)", point: (F) => { const h = M_(S, joints(S, P(F), F).handR); return [h[0], h[1] - mattressBob(F), h[2]]; }, radius: HAND_R, surface: box(MATTRESS) },
    { ...sp(GRAB.f, 1029), name: "washroom · THE GRAB: his right hand on the diver's glove", point: (F) => M_(S, joints(S, P(F), F).handR), radius: HAND_R,
      surface: (p) => { const F = grabF; return ball(M_(S, joints(S, washDiverPose(F), F).handL), HAND_R)(p); } });
  feet.push({ ...W, name: "washroom · right foot on the crate", foot: (F) => toM(P(F).footR.p), ground: CRATE_TOP + 0.034 * D_SCALE },
    { ...W, name: "washroom · left foot on the crate", foot: (F) => toM(P(F).footL.p), ground: CRATE_TOP + 0.034 * D_SCALE });
  clear.push({ ...W, name: "washroom · head ↔ walls, top and bottom", air: (F) => airTo(roomIn, H(F), HEAD_R) },
    { ...W, name: "washroom · head ↔ sink counter + vanity", air: (F) => Math.min(airTo(box(COUNTER), H(F), HEAD_R), airTo(box(VANITY), H(F), HEAD_R)) },
    { ...W, name: "washroom · head ↔ toilet, clock, lamp", air: (F) => Math.min(airTo(box(TOILET), H(F), HEAD_R), airTo(box(clockBox), H(F), HEAD_R), airTo(box(lampBox), H(F), HEAD_R)) },
    { ...W, name: "washroom · head ↔ mattress", air: (F) => airTo(mattressAt(F), H(F), HEAD_R) },
    { ...W, name: "washroom · torso ↔ door, vanity, counter, back wall", air: (F) => Math.min(T(box(doorBox))(F), T(box(VANITY))(F), T(box(COUNTER))(F), T((p) => p[2] - ROOM.z0)(F)) },
    { ...W, name: "washroom · torso ↔ mattress", air: (F) => T(mattressAt(F))(F) });
  // --- the diver (f893-1029) ---
  const DP = washDiverPose, DH = headM(S, DP), DT = (s: Surface) => torsoAir(S, DP, s), Dw = sp(893, 1029);
  const inside = (F: number) => shotAt(F).set === "washroom" && camLocal(S, F)[2] < ROOM.z1;   // the cut-away camera is outside on purpose
  clear.push({ ...W, name: "washroom · camera ↔ walls, vanity, counter, toilet, lamp, clock (inside shots)", minAir: 0.04, air: (F) => !inside(F) ? 1 : (() => { const c = camLocal(S, F);
    return Math.min(roomIn(c), box(VANITY)(c), box(COUNTER)(c), box(TOILET)(c), box(lampBox)(c), box(clockBox)(c), mattressAt(F)(c)); })() });
  clear.push({ ...W, name: "washroom · camera ↔ Harrison's head", minAir: 0.15, air: (F) => shotAt(F).set === "washroom" ? airTo(ball(camLocal(S, F), 0), H(F), HEAD_R) : 1 },
    { ...Dw, name: "washroom · camera ↔ diver's head", minAir: 0.15, air: (F) => shotAt(F).set === "washroom" ? airTo(ball(camLocal(S, F), 0), DH(F), HEAD_R) : 1 });
  clear.push({ ...Dw, name: "washroom · diver head ↔ walls and top", air: (F) => airTo(roomIn, DH(F), HEAD_R) },
    { ...Dw, name: "washroom · diver torso ↔ mattress", air: (F) => DT(mattressAt(F))(F) },
    { ...Dw, name: "washroom · diver torso ↔ walls", air: (F) => DT(roomIn)(F) },
    { ...Dw, name: "washroom · diver head ↔ Harrison's head", air: (F) => { const a = DH(F), b = H(F); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2 * HEAD_R; } },
    { ...Dw, name: "washroom · diver torso ↔ Harrison's torso", air: (F) => { const a = joints(S, DP(F), F).spine(0.5).p, b = joints(S, P(F), F).spine(0.5).p; return a.distanceTo(b) * D_SCALE - 2 * TORSO_R; } });
}
let grabF = GRAB.f; // the grab touch reads the diver at the same frame (set by the wrapper below)
{ const t = touches.find((x) => x.name.includes("THE GRAB"))!, pt = t.point; t.point = (F) => { grabF = F; return pt(F); }; }

// --- corridor: Harrison behind the door (f0-139), the crew (f70-139) ---
{ const S: SetId = "corridor", P = harrisonDoorPose, H = headM(S, P), T = (s: Surface) => torsoAir(S, P, s), W = sp(0, 139);
  /** the door slab in its own swinging frame (room metres) */
  const doorSurf = (F: number): Surface => (p) => { const a = doorOpen(F), x = p[0] - CDOOR.hinge, z = p[2] - (CORR.z0 - 0.02);
    const u = x * Math.cos(a) - z * Math.sin(a), w = x * Math.sin(a) + z * Math.cos(a); return box({ c: [CDOOR.w / 2, CDOOR.h / 2, 0], s: [CDOOR.w, CDOOR.h, 0.06] })([u, p[1], w]); };
  let df = 0; const dS: Surface = (p) => doorSurf(df)(p);
  const handOn = (side: "handL" | "handR") => (F: number): P3 => { df = F; return M_(S, joints(S, P(F), F)[side]); };
  touches.push({ ...sp(0, 100), name: "corridor · his left hand on the door, pulling it shut", point: handOn("handL"), radius: HAND_R, surface: dS },
    { ...sp(0, 100), name: "corridor · his right hand on the door", point: handOn("handR"), radius: HAND_R, surface: dS });
  feet.push({ ...W, name: "corridor · his right foot", foot: (F) => fM(P(F).footR.p), ground: 0.034 * D_SCALE }, { ...W, name: "corridor · his left foot", foot: (F) => fM(P(F).footL.p), ground: 0.034 * D_SCALE });
  clear.push({ ...W, name: "corridor · his head ↔ the door", air: (F) => airTo(doorSurf(F), H(F), HEAD_R) },
    { ...W, name: "corridor · his torso ↔ the door", air: (F) => T(doorSurf(F))(F) });
  for (const [nm, CP] of [["A", crewAPose], ["B", crewBPose]] as const) {
    const CH = headM(S, CP), CT = (s: Surface) => torsoAir(S, CP, s);
    clear.push({ ...sp(70, 139), name: `corridor · crew ${nm} torso ↔ the corridor walls`, air: (F) => CT((p) => Math.min(p[2] - CORR.z0, CORR.z1 - p[2]))(F) },
      { ...sp(70, 139), name: `corridor · crew ${nm} head ↔ ceiling`, air: (F) => airTo((p) => CORR.h - 0.14 - p[1], CH(F), HEAD_R) });
  }
  // the lens: no head ever comes within 15 cm of the camera (a head through the near plane pops)
  for (const [nm, CP] of [["A", crewAPose], ["B", crewBPose], ["Harrison", harrisonDoorPose]] as const) { const CH = headM(S, CP);
    clear.push({ ...sp(nm === "Harrison" ? 0 : 70, 139), name: `corridor · camera ↔ ${nm}'s head`, minAir: 0.15, air: (F) => airTo(ball(camLocal(S, F), 0), CH(F), HEAD_R) }); }
  clear.push({ ...sp(70, 139), name: "corridor · crew A ↔ crew B (torsos)", air: (F) => { const a = joints(S, crewAPose(F), F).spine(0.5).p, b = joints(S, crewBPose(F), F).spine(0.5).p; return a.distanceTo(b) * D_SCALE - 2 * TORSO_R; } });
}
// --- bell: Harrison seated (f1030-1061): seat on the bench, feet on the floor, head and back clear of the curved wall (the seated Z-offset rule) ---
{ const S: SetId = "bell", P = harrisonBellPose, H = headM(S, P), T = (s: Surface) => torsoAir(S, P, s), W = sp(1030, 1061);
  const wall: Surface = (p) => BELL.r - Math.hypot(p[0], p[2]);
  touches.push({ ...W, name: "bell · seat (hem) on the bench slats", point: (F) => fM(P(F).hips), radius: 0, surface: (p) => p[1] - (BELL.bench.y + 0.025), maxGap: 0.006 });
  feet.push({ ...W, name: "bell · right foot on the floor", foot: (F) => fM(P(F).footR.p), ground: 0.034 * D_SCALE }, { ...W, name: "bell · left foot on the floor", foot: (F) => fM(P(F).footL.p), ground: 0.034 * D_SCALE });
  clear.push({ ...W, name: "bell · head ↔ curved wall (seated Z-offset)", air: (F) => airTo(wall, H(F), HEAD_R) },
    { ...W, name: "bell · back (torso) ↔ curved wall", air: (F) => T(wall)(F) },
    { ...W, name: "bell · head ↔ ceiling", air: (F) => airTo((p) => BELL.h - p[1], H(F), HEAD_R) });
  const seatR = Math.hypot(...[P(1040).hips[0], P(1040).hips[2]].map((x) => x * D_SCALE) as [number, number]);
  clear.push({ ...W, name: `bell · seat over the bench (radius ${seatR.toFixed(2)} m in 0.66-1.08)`, air: () => Math.min(seatR - 0.66, 1.08 - seatR) });
}
const con = checkContacts({ frames: FRAMES, touches, feet, clear });

// ======================= FACE LIGHT (rule 3) for every frame Harrison is on =======================
const deg = (r: number) => (r * 180) / Math.PI, angXZ = (v: V3) => Math.atan2(v[0], v[2]);
const toV = (p: P3 | number[]): V3 => [p[0], p[1], p[2]];
const keyD = (set: SetId, F: number): V3 => {
  if (set === "washroom") return F >= 930 ? toD(toV(toM(washDiverPose(F).handR))) as V3 : toD(LAMP.pos);
  if (set === "corridor") return fD(toV(BEHIND_LAMP)); if (set === "bell") return fD(toV(BELL_LAMP)); return fD(toV(CORR_LAMPS[1]));
};
let worst = 0, wf = 0, n = 0;
const harrisons = ACTORS.filter((a) => a.brown);
for (const a of harrisons) for (let F = a.span[0]; F <= a.span[1]; F++) {
  const p = a.pose(F), j = joints(a.set, p, F), h: V3 = [j.head.x, j.head.y, j.head.z], c = camD(a.set, F), l = keyD(a.set, F), turn = p.head?.turn ?? p.turn;
  const raw: V3 = [l[0] - h[0], l[1] - h[1], l[2] - h[2]], got = faceLight(turn, h, c, l), d = headOffCamera(turn, h, c);
  let e = angXZ(got) - (angXZ(raw) - d); while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
  n++; if (Math.abs(e) > Math.abs(worst)) { worst = e; wf = F; }
}
const flOk = Math.abs(deg(worst)) <= 1.0;
const p0 = harrisonPose(560), j0 = joints("washroom", p0, 560), h0: V3 = [j0.head.x, j0.head.y, j0.head.z], c0 = camD("washroom", 560), l0 = toD(LAMP.pos), toCam0 = Math.atan2(c0[0] - h0[0], c0[2] - h0[2]);
const side = (dT: number) => { const g = faceLight(toCam0 + dT, h0, c0, l0); return Math.sin(angXZ(g) - toCam0) * Math.hypot(g[0], g[2]); };
const sw = [-0.6, -0.3, 0, 0.3, 0.6].map(side), mono = sw.every((v, i) => i === 0 || v < sw[i - 1] - 1e-3) || sw.every((v, i) => i === 0 || v > sw[i - 1] + 1e-3);
const faceLines = [`FACE LIGHT recomputed every frame for Harrison (${n} frames in 3 sets): worst error ${deg(worst).toFixed(2)}° at f${wf} (≤ 1°) → ${flOk ? "PASS" : "FAIL"}`,
  `FACE LIGHT head sweep −0.6…+0.6 rad: lit side ${sw.map((v) => v.toFixed(2)).join(" → ")} (monotonic) → ${mono ? "PASS" : "FAIL"}`];

// ======================= ALIVE (rule 5): Harrison's head moves on every frame he is on =======================
let least = Infinity, lf = 0;
for (const a of harrisons) { const H = headM(a.set, a.pose); for (let F = a.span[0] + 1; F <= a.span[1]; F++) { const p = H(F - 1), q = H(F), d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (d < least) { least = d; lf = F; } } }
const alive = least >= 0.001, aliveLine = `ALIVE Harrison's head moves ≥ 1 mm every frame (f0-139, f304-1029, f1030-1061): least ${(least * 1000).toFixed(1)} mm at f${lf} → ${alive ? "PASS" : "FAIL"}`;

// ======================= STORY beats on the word clock =======================
const beat = (name: string, ok: boolean, info: string) => `BEAT ${name}: ${info} → ${ok ? "PASS" : "FAIL"}`;
const beats = [
  beat("door slams shut by f4 (word 'locked' f4)", doorOpen(4) < 1e-6 && doorOpen(0) > 0.2, `door ${doorOpen(0).toFixed(2)} rad at f0, ${doorOpen(4).toFixed(2)} at f4`),
  beat("cut-away visible on 'air' (f548)", shotAt(548).set === "washroom" && camAt(548).pos[2] > ROOM.z1, `camera z ${camAt(548).pos[2].toFixed(2)} m > front wall ${ROOM.z1}`),
  beat("grab lands on 'grabbed' (f967)", GRAB.f === 967 && shotAt(967).set === "washroom", `grab f${GRAB.f}, shot ${shotAt(967).set}`),
  beat("under water on row 9 (f464-491)", camAt(470).pos[1] < WATER_Y, `camera y ${camAt(470).pos[1].toFixed(2)} m < water ${WATER_Y}`),
];
const beatsOk = beats.every((b) => b.endsWith("PASS"));

const pass = fmt && pocket && castOk && cam.pass && con.pass && flOk && mono && alive && beatsOk;
console.log(["FORMAT", fmtLine, pocketLine, castLine, "", "CAMERA (all 13 shots)", ...cam.lines, "", "CONTACTS", ...con.lines, "", "RULES", ...faceLines, aliveLine, "", "STORY", ...beats, "", `RESULT: ${pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(pass ? 0 : 1);
