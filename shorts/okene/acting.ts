// The Air Pocket · THE ACTING: Harrison's pose as a PURE function of the frame (no three.js scene, no browser), plus the light his face is shaded with.
// Group space: the characters' group stands on the crate top (CRATE_TOP), scaled to D_SCALE; x, z as the room; y = D above the crate top.
import { local, DIM, type Pose3, type V3 } from "../../kit/character/skeleton";
import { blinkAt, faceChange, ramp, mix, mix3 } from "../../kit/character/motion";
import { HARRISON, HARRISON_COLD } from "./cast";
import { D_SCALE, CRATE_TOP, HARRISON_AT, COUNTER, SINK_Y, MATTRESS, ROWS, washCam, mattressBob } from "./layout";

/** radius of the hand ball in metres (DIM.hand 0.08 D × D_SCALE) */
export const HAND_R = 0.08 * D_SCALE;
/** room metres → group D */
export const toD = (p: [number, number, number]): V3 => [p[0] / D_SCALE, (p[1] - CRATE_TOP) / D_SCALE, p[2] / D_SCALE];
/** group D → room metres */
export const toM = (p: V3 | { x: number; y: number; z: number }): [number, number, number] => {
  const q = Array.isArray(p) ? p : [p.x, p.y, p.z]; return [q[0] * D_SCALE, q[1] * D_SCALE + CRATE_TOP, q[2] * D_SCALE]; };

const AT: [number, number] = [HARRISON_AT[0] / D_SCALE, HARRISON_AT[1] / D_SCALE];
const CAM_MID = toD(washCam((ROWS.washroom[0] + ROWS.washroom[1]) / 2).pos);
/** his body faces the camera in the middle of the shot (a fixed point, so the body does not spin with the moving camera) */
const TURN = Math.atan2(CAM_MID[0] - AT[0], CAM_MID[2] - AT[1]);

/** where his LEFT hand grips: under the counter's front edge (the old top of the sink, now facing down), the ball just touching it */
export const HAND_ON_SINK: [number, number, number] = [COUNTER.c[0] - COUNTER.s[0] / 2 + 0.05, SINK_Y - HAND_R - 0.001, -0.45];
/** where his RIGHT hand rests: on the floating mattress, 12 cm in from its right edge; it rides the mattress up and down */
export const handOnMattress = (F: number): [number, number, number] =>
  [MATTRESS.c[0] + MATTRESS.s[0] / 2 - 0.12, MATTRESS.c[1] + MATTRESS.s[1] / 2 + mattressBob(F) + HAND_R + 0.001, -0.2];

/** shiver: the head runs a tiny fast circle (2.5 mm at 2.2 rad/f) so it moves on EVERY frame (rule 5: never frozen), breathing on top */
const SHIVER_R = 0.005, SHIVER_W = 2.2;

export function harrisonPose(f: number): Pose3 {
  const breath = Math.sin((f / 30) * 2 * Math.PI * 0.42), sx = SHIVER_R * Math.cos(f * SHIVER_W), sy = SHIVER_R * Math.sin(f * SHIVER_W);
  const hips: V3 = [AT[0] + 0.25 * sx, 1.21 + 0.006 * breath, AT[1]];
  // the free foot rests flat a little open; both feet planted on the crate top (ankle height DIM 0.034 D)
  const floor = 0.034, support = { p: local([AT[0], floor, AT[1]], TURN, 0.22, 0, 0), heading: TURN - 0.5 }, other = { p: local([AT[0], floor, AT[1]], TURN, -0.24, 0, 0.05), heading: TURN + 0.5 };
  // the head: looks up to the air, and slowly turns between the lamp side and the camera (this exercises rule 3)
  const look = Math.sin((f - ROWS.washroom[0]) / 70);
  const head = { turn: TURN + 0.42 * look, tilt: 0.06 * look, dx: sx, dy: sy + 0.01 * breath };
  const scare = ramp(f, ROWS.washroom[0], ROWS.washroom[0] + 10);
  let face = faceChange(HARRISON.face, HARRISON_COLD, scare);
  face = { ...face, blink: blinkAt(f, [330, 402, 471, 538, 588, 655, 720, 790]) };
  return { hips, turn: TURN, lean: [0.02 * sx, -0.03], bend: [0, -0.02], head,
    footR: support, footL: other, kneePoleR: local([0, 0, 0], TURN, 0.3, 0, 1), kneePoleL: local([0, 0, 0], TURN, -0.3, 0, 1),
    handR: toD(handOnMattress(f)), handL: toD(HAND_ON_SINK),
    elbowPoleR: local([0, 0, 0], TURN, 1, -0.6, -0.2), elbowPoleL: local([0, 0, 0], TURN, -1, -0.2, -0.4), face };
}

export const POSES = [{ id: "harrison", pose: harrisonPose, style: HARRISON.style }];

// ---------- rule 3: the face is shaded by the light AS SEEN BY THE TURNED HEAD ----------
// The head is a card that always faces the camera, so the kit shades it against the light in world space. To make the shade follow
// the head's REAL turn, the light is rotated about the vertical by the angle between the camera direction and where the head faces:
// turn towards the lamp → the lit side grows; turn away → the crescent of shade moves across the face. Recomputed every frame.
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** signed angle (rad, about +y) from the direction to the camera to where the head faces */
export const headOffCamera = (headTurn: number, head: V3, cam: V3) => {
  const toCam = Math.atan2(cam[0] - head[0], cam[2] - head[2]); let d = headTurn - toCam;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
/** the light vector (group space) for the face: lamp direction from the head, turned by the head's offset from the camera.
 *  Quantised to 0.01 so the kit's material cache (keyed by the light) stays small. */
export const faceLight = (headTurn: number, head: V3, cam: V3, lamp: V3): V3 => {
  const raw = norm([lamp[0] - head[0], lamp[1] - head[1], lamp[2] - head[2]]), d = headOffCamera(headTurn, head, cam);
  return rotY(raw, -d).map((x) => Math.round(x * 100) / 100) as V3;
};
export { DIM, mix, mix3 };
