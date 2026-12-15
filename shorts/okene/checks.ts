// The Air Pocket · CHECKS WITHOUT RENDERING: format, the washroom camera, every contact and clearance, the face light (rule 3) and the shiver (rule 5).
//   npx esbuild shorts/okene/checks.ts --bundle --platform=node --outfile=out/checks.cjs --log-level=error && node out/checks.cjs
// Exit code 0 = all PASS, 1 = something FAILS. It only reports: fix the numbers in layout.ts / acting.ts and run it again.
import * as THREE from "three";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, airTo, type P3, type Surface } from "../../checkers/contacts";
import { solvePose, DIM, type Pose3, type V3 } from "../../kit/character/skeleton";
import { washCam, FRAMES, FPS, WIDTH, HEIGHT, ROWS, D_SCALE, ROOM, COUNTER, VANITY, TOILET, DOOR, CLOCK, LAMP, CRATE_TOP, POCKET_M, type Box } from "./layout";
import { harrisonPose, HAND_R, toD, toM, faceLight, headOffCamera } from "./acting";
import { MATTRESS, mattressBob } from "./layout";

const [A, B] = ROWS.washroom, span = { from: A, to: B };
/** the solved skeleton at frame F, with the same view direction the renderer uses */
const joints = (pose: Pose3, F: number) => { const c = toD(washCam(F).pos);
  return solvePose(pose, new THREE.Vector3(c[0] - pose.hips[0], c[1] - pose.hips[1] - 1.5, c[2] - pose.hips[2]).normalize()); };
/** signed distance to a box (m): + outside, − inside */
const box = (b: Box, grow = 0): Surface => (p) => { const q = [0, 1, 2].map((i) => Math.abs(p[i] - b.c[i]) - b.s[i] / 2 - grow);
  const o = Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)); return o + Math.min(Math.max(q[0], q[1], q[2]), 0); };
/** inside a closed room: distance to the nearest wall, top or bottom (+ = inside) */
const roomIn: Surface = (p) => Math.min(p[0] - ROOM.x0, ROOM.x1 - p[0], p[1] - ROOM.y0, ROOM.y1 - p[1], p[2] - ROOM.z0, ROOM.z1 - p[2]);
const HEAD_R = (DIM.headR + DIM.inkHead) * D_SCALE;
const head = (F: number): P3 => toM(joints(harrisonPose(F), F).head);
/** torso as a column of balls from the hem to the chin (m) */
const torsoAir = (F: number, s: Surface) => { const p = harrisonPose(F), j = joints(p, F); let w = Infinity;
  for (let t = 0; t <= 1; t += 0.125) w = Math.min(w, airTo(s, toM(j.spine(t * DIM.chin / DIM.spineLen).p), DIM.rmax * D_SCALE)); return w; };
const doorBox: Box = { c: [DOOR.x + 0.06, (DOOR.y0 + DOOR.y1) / 2, (DOOR.z0 + DOOR.z1) / 2], s: [0.25, DOOR.y1 - DOOR.y0, DOOR.z1 - DOOR.z0] };   // slab + wheel
const toiletBox: Box = TOILET, clockBox: Box = { c: [CLOCK.x, CLOCK.y, ROOM.z0 + 0.03], s: [2 * CLOCK.r, 2 * CLOCK.r, 0.06] };
const lampBox: Box = { c: [LAMP.pos[0], LAMP.pos[1], LAMP.pos[2]], s: [0.2, 0.3, 0.16] };
const mattressAt = (F: number): Surface => box({ c: [MATTRESS.c[0], MATTRESS.c[1] + mattressBob(F), MATTRESS.c[2]], s: MATTRESS.s });

// ---------- FORMAT (rule 2) ----------
const fmt = WIDTH === 1080 && HEIGHT === 1920 && FPS === 30;
const fmtLine = `FORMAT composition ${WIDTH}x${HEIGHT} at ${FPS} fps (= 1080x1920 at 30) → ${fmt ? "PASS" : "FAIL"} · tests render with --scale=0.5 = 540x960 (rule 1)`;
const pocket = Math.abs(POCKET_M - 1.2192) < 0.02, pocketLine = `POCKET air pocket ${(POCKET_M * 100).toFixed(1)} cm (4 ft = 121.9 cm ± 2) → ${pocket ? "PASS" : "FAIL"}`;

// ---------- CAMERA (set C only, until the cut list is built in step 6) ----------
const cam = checkCamera({ frames: B - A, height: HEIGHT, shot: (F) => washCam(F + A), cuts: [], limits: { maxCuts: 0 } });

// ---------- CONTACTS and CLEARANCE (rule 4) ----------
const con = checkContacts({ frames: FRAMES,
  touches: [
    { ...span, name: "left hand under the sink counter", point: (F) => toM(joints(harrisonPose(F), F).handL), radius: HAND_R, surface: box(COUNTER) },
    // the mattress bobs: measure the hand in the mattress's own frame (hand minus the bob) against the mattress at rest
    { ...span, name: "right hand on the floating mattress", point: (F) => { const h = toM(joints(harrisonPose(F), F).handR); return [h[0], h[1] - mattressBob(F), h[2]]; }, radius: HAND_R, surface: box(MATTRESS) },
  ],
  feet: [
    { ...span, name: "right foot on the crate", foot: (F) => toM(harrisonPose(F).footR.p), ground: CRATE_TOP + 0.034 * D_SCALE },
    { ...span, name: "left foot on the crate", foot: (F) => toM(harrisonPose(F).footL.p), ground: CRATE_TOP + 0.034 * D_SCALE },
  ],
  clear: [
    { ...span, name: "head ↔ walls, top (old floor) and bottom", air: (F) => airTo(roomIn, head(F), HEAD_R) },
    { ...span, name: "head ↔ sink counter + vanity", air: (F) => Math.min(airTo(box(COUNTER), head(F), HEAD_R), airTo(box(VANITY), head(F), HEAD_R)) },
    { ...span, name: "head ↔ toilet", air: (F) => airTo(box(toiletBox), head(F), HEAD_R) },
    { ...span, name: "head ↔ clock", air: (F) => airTo(box(clockBox), head(F), HEAD_R) },
    { ...span, name: "head ↔ lamp", air: (F) => airTo(box(lampBox), head(F), HEAD_R) },
    { ...span, name: "head ↔ mattress", air: (F) => airTo(mattressAt(F), head(F), HEAD_R) },
    { ...span, name: "torso ↔ door", air: (F) => torsoAir(F, box(doorBox)) },
    { ...span, name: "torso ↔ vanity + counter", air: (F) => Math.min(torsoAir(F, box(VANITY)), torsoAir(F, box(COUNTER))) },
    { ...span, name: "torso ↔ mattress", air: (F) => torsoAir(F, mattressAt(F)) },
    { ...span, name: "torso ↔ back wall", air: (F) => torsoAir(F, (p) => p[2] - ROOM.z0) },
  ] });

// ---------- FACE LIGHT (rule 3): the face light follows the head's real turn ----------
const deg = (r: number) => (r * 180) / Math.PI;
const angXZ = (v: V3) => Math.atan2(v[0], v[2]);
let worst = 0, wf = A;
for (let F = A; F <= B; F++) {
  const p = harrisonPose(F), j = joints(p, F), h: V3 = [j.head.x, j.head.y, j.head.z], c = toD(washCam(F).pos), l = toD(LAMP.pos), turn = p.head?.turn ?? p.turn;
  const raw: V3 = [l[0] - h[0], l[1] - h[1], l[2] - h[2]], got = faceLight(turn, h, c, l), d = headOffCamera(turn, h, c);
  let e = angXZ(got) - (angXZ(raw) - d); while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
  if (Math.abs(e) > Math.abs(worst)) { worst = e; wf = F; }
}
const flOk = Math.abs(deg(worst)) <= 1.0;
// sweep: turning the head from −0.6 to +0.6 rad must move the light's sideways component (x in face space) monotonically
const p0 = harrisonPose(560), j0 = joints(p0, 560), h0: V3 = [j0.head.x, j0.head.y, j0.head.z], c0 = toD(washCam(560).pos), l0 = toD(LAMP.pos);
const toCam0 = Math.atan2(c0[0] - h0[0], c0[2] - h0[2]);
const side = (dT: number) => { const g = faceLight(toCam0 + dT, h0, c0, l0); return Math.sin(angXZ(g) - toCam0) * Math.hypot(g[0], g[2]); };
const sw = [-0.6, -0.3, 0, 0.3, 0.6].map(side), mono = sw.every((v, i) => i === 0 || v < sw[i - 1] - 1e-3) || sw.every((v, i) => i === 0 || v > sw[i - 1] + 1e-3);
const faceLines = [`FACE LIGHT recomputed every frame (f${A}-${B}): worst error ${deg(worst).toFixed(2)}° at f${wf} (≤ 1°) → ${flOk ? "PASS" : "FAIL"}`,
  `FACE LIGHT head sweep −0.6…+0.6 rad: lit side ${sw.map((v) => v.toFixed(2)).join(" → ")} (monotonic) → ${mono ? "PASS" : "FAIL"}`];

// ---------- ALIVE (rule 5): the head moves on every frame ----------
let least = Infinity, lf = A;
for (let F = A + 1; F <= B; F++) { const a = head(F - 1), b = head(F), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < least) { least = d; lf = F; } }
const alive = least >= 0.001, aliveLine = `ALIVE head moves ≥ 1 mm every frame (f${A}-${B}): least ${(least * 1000).toFixed(1)} mm at f${lf} → ${alive ? "PASS" : "FAIL"}`;

const pass = fmt && pocket && cam.pass && con.pass && flOk && mono && alive;
console.log(["FORMAT", fmtLine, pocketLine, "", "CAMERA (set C)", ...cam.lines, "", "CONTACTS", ...con.lines, "", "RULES", ...faceLines, aliveLine, "", `RESULT: ${pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(pass ? 0 : 1);
