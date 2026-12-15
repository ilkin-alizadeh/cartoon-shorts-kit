// The Air Pocket · THE ACTING: every pose is a PURE function of the frame (no three.js scene, no browser), plus the light the faces are shaded with.
// Each set has a characters' group scaled to D_SCALE: washroom → standing on the crate top (y = CRATE_TOP); corridor, seabed, bell → their floor (y = 0).
import { local, DIM, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { stepWalk, blinkAt, faceChange, ramp, mix, mix3, talk, type StepPlan } from "../../kit/character/motion";
import { HARRISON, HARRISON_COLD, HARRISON_GASP, HARRISON_RELIEF, CREW_A, CREW_B, DIVER, CREW_SHOCK, type CastMember } from "./cast";
import { D_SCALE, CRATE_TOP, HARRISON_AT, COUNTER, SINK_Y, MATTRESS, mattressBob } from "./layout";
import { CORR, CDOOR, CREW, DIVERS, SEAT, BELL, doorOpen, type SetId } from "./places";

/** radius of the hand ball in metres (DIM.hand 0.08 D × D_SCALE) */
export const HAND_R = 0.08 * D_SCALE;
/** washroom metres → washroom group D (the group stands on the crate top) */
export const toD = (p: [number, number, number]): V3 => [p[0] / D_SCALE, (p[1] - CRATE_TOP) / D_SCALE, p[2] / D_SCALE];
export const toM = (p: V3 | { x: number; y: number; z: number }): [number, number, number] => {
  const q = Array.isArray(p) ? p : [p.x, p.y, p.z]; return [q[0] * D_SCALE, q[1] * D_SCALE + CRATE_TOP, q[2] * D_SCALE]; };
/** floor-based sets: metres ↔ D */
export const fD = (p: [number, number, number]): V3 => [p[0] / D_SCALE, p[1] / D_SCALE, p[2] / D_SCALE];
export const fM = (p: V3 | { x: number; y: number; z: number }): [number, number, number] => { const q = Array.isArray(p) ? p : [p.x, p.y, p.z]; return [q[0] * D_SCALE, q[1] * D_SCALE, q[2] * D_SCALE]; };
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);
const towards = (p: [number, number], q: [number, number]) => Math.atan2(q[0] - p[0], q[1] - p[1]);

// ======================= HARRISON in the WASHROOM (f304-1029) =======================
const AT: [number, number] = [HARRISON_AT[0] / D_SCALE, HARRISON_AT[1] / D_SCALE];
/** his body faces the washroom's base camera position (fixed, so the body does not spin with the cuts) */
const TURN = towards(AT, [0.22 / D_SCALE, 1.45 / D_SCALE]);
/** LEFT hand: under the counter's front edge, the ball just touching it */
export const HAND_ON_SINK: [number, number, number] = [COUNTER.c[0] - COUNTER.s[0] / 2 + 0.05, SINK_Y - HAND_R - 0.001, -0.45];
/** RIGHT hand: on the floating mattress, riding it */
export const handOnMattress = (F: number): [number, number, number] =>
  [MATTRESS.c[0] + MATTRESS.s[0] / 2 - 0.12, MATTRESS.c[1] + MATTRESS.s[1] / 2 + mattressBob(F) + HAND_R + 0.001, -0.2];
/** THE GRAB (row 15): the point where his right hand closes on the diver's glove (washroom metres), and how far the diver's jerk drags it */
export const GRAB = { f: 967, at: [-0.19, 1.57, 0.01] as [number, number, number] };
export const grabDrag = (F: number): [number, number, number] => { const k = sm((F - 969) / 8) - 0.5 * sm((F - 980) / 20); return [-0.03 * k, 0.05 * k, 0.04 * k]; };
/** Harrison's hand (right) and the diver's hand (left) at frame F ≥ GRAB.f: two balls side by side, touching */
export const grabHands = (F: number) => { const d = grabDrag(F), c: [number, number, number] = [GRAB.at[0] + d[0], GRAB.at[1] + d[1], GRAB.at[2] + d[2]];
  return { harrison: [c[0] + HAND_R, c[1], c[2]] as [number, number, number], diver: [c[0] - HAND_R, c[1], c[2]] as [number, number, number] }; };

/** shiver: the head runs a tiny fast circle (2.5 mm at 2.2 rad/f) so it moves on EVERY frame (rule 5), breathing on top */
const SHIVER_R = 0.005, SHIVER_W = 2.2;
/** breathing: 0.42 Hz, short and fast while the air runs out (row 13, from f752) */
export const breathAt = (F: number) => { const fast = sm((F - 752) / 30) * (1 - sm((F - 893) / 10)); const ph = (F / 30) * 2 * Math.PI * (0.42 + 0.5 * fast); return { s: Math.sin(ph), fast }; };

export function harrisonPose(f: number): Pose3 {
  const { s: breath, fast } = breathAt(f), sx = SHIVER_R * Math.cos(f * SHIVER_W), sy = SHIVER_R * Math.sin(f * SHIVER_W);
  const hips: V3 = [AT[0] + 0.25 * sx, 1.21 + (0.006 - 0.003 * fast) * breath, AT[1]];
  const floor = 0.034, support = { p: local([AT[0], floor, AT[1]], TURN, 0.22, 0, 0), heading: TURN - 0.5 }, other = { p: local([AT[0], floor, AT[1]], TURN, -0.24, 0, 0.05), heading: TURN + 0.5 };
  // the head: slow look between the lamp side and the camera (exercises rule 3); in row 12 it follows the fish; in row 15 it snaps to the beam
  let look = Math.sin((f - 304) / 70) * 0.42;
  if (f >= 706 && f < 752) look = 0.35 * Math.sin((f - 706) / 9);
  if (f >= 893) look = mix(look, -0.45, ramp(f, 930, 945));
  const head = { turn: TURN + look, tilt: 0.05 * Math.sin((f - 304) / 70), dx: sx, dy: sy + 0.01 * breath };
  let face = faceChange(HARRISON.face, HARRISON_COLD, ramp(f, 304, 314));
  if (fast > 0.3) face = { ...face, mouth: "o", mouthOpen: 0.25 + 0.25 * Math.max(0, breath), mouthScale: 0.7 };
  if (f >= 940) face = faceChange(face, HARRISON_GASP, ramp(f, 940, 948));
  if (f >= 985) face = faceChange(HARRISON_GASP, HARRISON_RELIEF, ramp(f, 985, 1000));
  face = { ...face, blink: Math.max(face.blink ?? 0, blinkAt(f, [330, 402, 471, 538, 588, 655, 720, 790, 860, 912, 1005])) };
  // right hand: on the mattress, then it SHOOTS out to the diver's glove (f958 → f967) and holds on
  const onMat = handOnMattress(f), held = grabHands(Math.max(f, GRAB.f)).harrison;
  const k = ramp(f, 958, GRAB.f), handR = f >= GRAB.f ? toD(held) : mix3(toD(onMat), toD(held), k * k);
  const reachG = ramp(f, 958, GRAB.f);   // he leans into the grab
  return { hips, turn: TURN, lean: [0.02 * sx, -0.03 + 0.05 * reachG], bend: [0, -0.02], head,
    footR: support, footL: other, kneePoleR: dl(TURN, 0.3, 0, 1), kneePoleL: dl(TURN, -0.3, 0, 1),
    handR, handL: toD(HAND_ON_SINK), elbowPoleR: dl(TURN, 1, -0.6, -0.2), elbowPoleL: dl(TURN, -1, -0.2, -0.4), face };
}

// ======================= HARRISON behind the DOOR (corridor, f0-139) =======================
/** he stands 0.42 m behind the closed door, his face in the porthole; he pulls the door shut (f0-4), spins the wheel, then shakes his head (row 3) */
export const DOOR_AT: [number, number] = [CDOOR.hinge + CDOOR.w / 2, CORR.z0 - 0.55];
const DT = 0; // faces +z (the corridor, the camera)
export function harrisonDoorPose(f: number): Pose3 {
  const sx = SHIVER_R * Math.cos(f * SHIVER_W), sy = SHIVER_R * Math.sin(f * SHIVER_W), back = 0;
  const at: [number, number] = [DOOR_AT[0] / D_SCALE, (DOOR_AT[1] - back) / D_SCALE];
  const hips: V3 = [at[0], 1.21, at[1]], floor = 0.034;
  const shake = f >= 92 && f < 124 ? 0.35 * Math.sin((f - 92) / 32 * 4 * Math.PI) * Math.sin(Math.PI * (f - 92) / 32) : 0;
  // hands: both on the door's inner face (closed from f4), pushing; then the right hand drops (row 3)
  // the hands ride the door's inner face while it swings shut (door hinged at CDOOR.hinge, rotation.y = doorOpen)
  const onDoor = (x: number, y: number): V3 => { const a = doorOpen(f), u = x - CDOOR.hinge, n = 0.03 + HAND_R + 0.001;
    return [(CDOOR.hinge + u * Math.cos(a) - n * Math.sin(a)) / D_SCALE, y / D_SCALE, (CORR.z0 - 0.02 - u * Math.sin(a) - n * Math.cos(a)) / D_SCALE]; };
  const handL: V3 = onDoor(DOOR_AT[0] + 0.26, 0.97), handRdoor: V3 = onDoor(DOOR_AT[0] - 0.24, 0.92);
  const handR = mix3(handRdoor, local(hips, DT, 0.5, 0.35, 0.15), ramp(f, 100, 112));
  const face0: Face = { eyes: "O", mouth: "teeth", brows: { ang: 0.3, height: 0.08 }, eyesY: 0.02 };
  let face = f < 70 ? face0 : faceChange(face0, { eyes: "O", mouth: "wavy", brows: { ang: 0.25, height: 0.06 } }, ramp(f, 70, 80));
  face = { ...face, blink: blinkAt(f, [36, 84, 130]) };
  return { hips: [hips[0] + 0.25 * sx, hips[1], hips[2]], turn: DT, lean: [0, (f < 70 ? 0.06 : 0.02) - 0.1 * sm((f - 112) / 20)], head: { turn: DT + shake, dx: sx, dy: sy },
    footR: { p: [at[0] - 0.22, floor, at[1]], heading: -0.5 }, footL: { p: [at[0] + 0.22, floor, at[1]], heading: 0.5 },
    kneePoleR: dl(DT, 0.3, 0, 1), kneePoleL: dl(DT, -0.3, 0, 1), handR, handL: mix3(handL, local(hips, DT, -0.5, 0.35, 0.15), ramp(f, 100, 112)),
    elbowPoleR: dl(DT, 1, -0.5, -0.3), elbowPoleL: dl(DT, -1, -0.5, -0.3), face };
}

// ======================= the CREW in the corridor (row 3) =======================
const crewPlan = (f0: number, z: number): StepPlan => ({ f0, origin: [-2.3 / D_SCALE, z / D_SCALE], heading: Math.PI / 2, L: 1.5, width: 0.17, steps: 6, height: 1.21, drop: 0.14 });
export const CREW_PLANS = [crewPlan(CREW.f0, 0.0), crewPlan(CREW.f0 + 9, -0.4)];   // lanes clear of the lens (camera z ≥ 0.55)
const crewPose = (plan: StepPlan, glance: number) => (f: number): Pose3 => {
  const w = stepWalk(plan, f), turn = plan.heading - 0.5, sw = 0.45 * w.forwardR;
  const handR = local(w.hips, turn, 0.55, 0.45, 0.2 - sw), handL = local(w.hips, turn, -0.55, 0.45, 0.2 + sw);
  const face = { ...faceChange({ eyes: "O", mouth: "o", brows: { ang: 0.2, height: 0.05 } } as Face, CREW_SHOCK, ramp(f, glance, glance + 4)), blink: blinkAt(f, [plan.f0 + 30]) };
  return { hips: w.hips, turn, lean: [0.08, 0.02 * w.env], footR: w.footR, footL: w.footL, handR, handL,
    elbowPoleR: dl(turn, 1, -0.3, -0.4), elbowPoleL: dl(turn, -1, -0.3, -0.4), kneePoleR: dl(turn, 0.2, 0, 1), kneePoleL: dl(turn, -0.2, 0, 1),
    head: { turn: f >= glance && f < glance + 14 ? turn - 1.2 : turn + 0.5 }, face };
};
export const crewAPose = crewPose(CREW_PLANS[0], 99), crewBPose = crewPose(CREW_PLANS[1], 103);
export const CREW_WALK_END = (p: StepPlan) => p.f0 + Math.ceil(p.steps * 10.6);

// ======================= the DIVERS =======================
/** a diver hanging in the water: hips at `hips` (D), legs fluttering, right hand holding the torch towards `aim`, left hand out (or at `reach`) */
const diverPose = (hips: V3, turn: number, f: number, aim: V3, reach?: V3, startle = 0): Pose3 => {
  const fl = Math.sin(f * 0.35), face: Face = { ...faceChange({ eyes: "O", mouth: "line", brows: { ang: 0.05, height: 0.02 } }, CREW_SHOCK, startle), blink: blinkAt(f, [850, 905, 1001]) };
  const d = [aim[0] - hips[0], aim[1] - hips[1] - 1.0, aim[2] - hips[2]], l = Math.hypot(d[0], d[1], d[2]) || 1;
  const handR: V3 = [hips[0] + local([0, 0, 0], turn, 0.35, 0, 0)[0] + (d[0] / l) * 0.6, hips[1] + 1.0 + (d[1] / l) * 0.4, hips[2] + local([0, 0, 0], turn, 0.35, 0, 0)[2] + (d[2] / l) * 0.6];
  return { hips, turn, lean: [0, 0.05], head: { turn },
    footR: { p: local(hips, turn, 0.2, -1.15 + 0.08 * fl, -0.2 - 0.12 * fl), heading: turn, toe: 0.9 }, footL: { p: local(hips, turn, -0.2, -1.15 - 0.08 * fl, -0.2 + 0.12 * fl), heading: turn, toe: 0.9 },
    kneePoleR: dl(turn, 0.2, 0, 1), kneePoleL: dl(turn, -0.2, 0, 1), handR, handL: reach ?? local(hips, turn, -0.6, 0.6, 0.3),
    elbowPoleR: dl(turn, 1, -0.4, -0.2), elbowPoleL: dl(turn, -1, -0.4, -0.2), face };
};
/** the seabed divers (row 14), floor-based D; they aim at the wreck */
export const seabedDiverPose = (i: number) => (f: number): Pose3 => {
  const d = DIVERS[i], k = sm((f - d.f0) / 55), y = d.y0 + (d.y1 - d.y0) * k;
  const hips = fD([d.x + 0.15 * Math.sin(f * 0.05 + i), y, d.z]);
  return diverPose(hips, towards([hips[0], hips[2]], [0, 0]) + 0.6, f, fD([0, 3.0, 0]));
};
/** the diver in the washroom (row 15), washroom D: swims in from the front-left at the water line, aims the torch at Harrison, reaches; jerks back at the grab */
export const DIVER_IN = { from: [-0.95, 0.98, 1.2] as [number, number, number], to: [-0.45, 1.0, 0.45] as [number, number, number] };
export function washDiverPose(f: number): Pose3 {
  const k = sm((f - 893) / 55), dr = grabDrag(f), jerk = f >= 969 ? 1 : 0;
  const p: [number, number, number] = [mix(DIVER_IN.from[0], DIVER_IN.to[0], k) + dr[0] * 1.4, mix(DIVER_IN.from[1], DIVER_IN.to[1], k) + 0.02 * Math.sin(f * 0.2), mix(DIVER_IN.from[2], DIVER_IN.to[2], k) + dr[2] * 1.4];
  const hips = toD(p), turn = towards([hips[0], hips[2]], [AT[0], AT[1]]);
  const reach = f >= GRAB.f ? toD(grabHands(f).diver) : mix3(local(hips, turn, -0.6, 0.6, 0.3), toD(grabHands(GRAB.f).diver), ramp(f, 945, GRAB.f));
  return diverPose(hips, turn, f, [AT[0], 2.6, AT[1]], reach, jerk * ramp(f, 969, 973));
}

// ======================= HARRISON in the BELL (row 16): seated on the bench =======================
export function harrisonBellPose(f: number): Pose3 {
  const at: [number, number] = [SEAT.x / D_SCALE, SEAT.z / D_SCALE], turn = 0.15, breath = Math.sin((f / 30) * 2 * Math.PI * 0.3);
  const hips: V3 = [at[0], (BELL.bench.y + 0.025 + 0.004) / D_SCALE, at[1]];   // the hem rests on the slats' top
  const fr = (s: number) => ({ p: local([at[0], 0.034, at[1]], turn, 0.22 * s, 0, 1.0), heading: turn + 0.2 * s });
  const relief = ramp(f, 1030, 1040), toHatch = ramp(f, 1046, 1052);
  let face = faceChange(HARRISON_GASP, HARRISON_RELIEF, relief); face = { ...face, blink: blinkAt(f, [1036, 1060]) };
  // rule 4 (seated): he leans a little FORWARD, away from the curved wall, so the big head keeps its air; rule 5: a small tired tremble circle
  return { hips, turn, lean: [0, 0.05 + 0.01 * breath], head: { turn: turn + 0.55 * toHatch, dy: 0.01 * breath + 0.004 * Math.sin(f * 1.7), dx: 0.004 * Math.cos(f * 1.7) },
    footR: fr(1), footL: fr(-1), kneePoleR: dl(turn, 0.15, 0.5, 1), kneePoleL: dl(turn, -0.15, 0.5, 1),
    handR: local(hips, turn, 0.35, 0.25, 0.6), handL: local(hips, turn, -0.35, 0.25, 0.6), elbowPoleR: dl(turn, 1, -0.5, -0.3), elbowPoleL: dl(turn, -1, -0.5, -0.3), face };
}

// ======================= who is where =======================
export type Actor = { id: string; set: SetId; span: [number, number]; pose: (f: number) => Pose3; cast: CastMember; diver?: boolean; brown?: boolean };
export const ACTORS: Actor[] = [
  { id: "harrison@door", set: "corridor", span: [0, 139], pose: harrisonDoorPose, cast: HARRISON, brown: true },
  { id: "crewA", set: "corridor", span: [70, 139], pose: crewAPose, cast: CREW_A },
  { id: "crewB", set: "corridor", span: [70, 139], pose: crewBPose, cast: CREW_B },
  { id: "harrison", set: "washroom", span: [304, 1029], pose: harrisonPose, cast: HARRISON, brown: true },
  { id: "diver@wash", set: "washroom", span: [893, 1029], pose: washDiverPose, cast: DIVER, diver: true },
  { id: "diver1", set: "seabed", span: [827, 892], pose: seabedDiverPose(0), cast: DIVER, diver: true },
  { id: "diver2", set: "seabed", span: [827, 892], pose: seabedDiverPose(1), cast: DIVER, diver: true },
  { id: "harrison@bell", set: "bell", span: [1030, 1061], pose: harrisonBellPose, cast: HARRISON, brown: true },
];
export const actorsAt = (F: number, set: SetId) => ACTORS.filter((a) => a.set === set && F >= a.span[0] && F <= a.span[1]);
/** kept for the first checkpoint's checks */
export const POSES = [{ id: "harrison", pose: harrisonPose, style: HARRISON.style }];

// ---------- rule 3: the face is shaded by the light AS SEEN BY THE TURNED HEAD ----------
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const headOffCamera = (headTurn: number, head: V3, cam: V3) => {
  const toCam = Math.atan2(cam[0] - head[0], cam[2] - head[2]); let d = headTurn - toCam;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
/** the light vector (group space) for the face: the key light's direction from the head, turned by the head's offset from the camera; quantised to 0.01 */
export const faceLight = (headTurn: number, head: V3, cam: V3, lamp: V3): V3 => {
  const raw = norm([lamp[0] - head[0], lamp[1] - head[1], lamp[2] - head[2]]), d = headOffCamera(headTurn, head, cam);
  return rotY(raw, -d).map((x) => Math.round(x * 100) / 100) as V3;
};
export { DIM, mix, mix3, talk };
