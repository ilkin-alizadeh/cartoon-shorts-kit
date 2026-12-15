// The Air Pocket · PLACES A, B, D, E and THE SHOT LIST: numbers and pure functions only (no three.js), read by the scene AND the checkers.
// Set C (the washroom) keeps its numbers in layout.ts. Every set is built at its own origin; only one is visible per frame.
import { ROOM, WATER_Y, HARRISON_AT } from "./layout";

export type V3n = [number, number, number];
export type SetId = "corridor" | "sea" | "washroom" | "seabed" | "bell";

// ---------- A · the ship corridor (metres: x along the corridor, y up from the deck, z across; the door is in the back wall z = −0.75) ----------
export const CORR = { x0: -5, x1: 3.2, z0: -0.75, z1: 0.75, h: 2.2, water: 0.12 };
/** the washroom door: hinge at x = −0.42, 0.84 wide, porthole Ø 0.5 at y 1.55; wheel at y 1.05 */
export const CDOOR = { hinge: -0.42, w: 0.84, h: 1.95, port: { y: 1.42, r: 0.25 }, wheelY: 0.84 };
/** the room behind the door (upright washroom): Harrison stands 0.35 m behind the porthole */
export const BEHIND = { z: CORR.z0 - 0.42, depth: 1.6 };
/** list of the corridor's tilt (rad, roll about x) — it lurches on "sinking" */
export const corrTilt = (F: number) => -(0.12 + 0.1 * smooth((F - 44) / 16) + 0.012 * Math.sin(F * 0.25));
/** the door: open 0.45 rad at f0, slams shut at f4 */
export const doorOpen = (F: number) => 0.25 * (1 - smooth(F / 4));
/** the wheel lock spins from f18 to f40 */
export const wheelTurn = (F: number) => 2.4 * Math.PI * smooth((F - 18) / 22);
/** the two crewmates splash past from f70 (walk plans in acting.ts) */
export const CREW = { from: -4.2, to: 2.5, z: 0.12, f0: 66 };

// ---------- B · the night sea (metres; the tug floats at the origin, bow +x) ----------
/** the tug's roll: the wave lifts and flips it hull-up between f184 and f208 */
export const tugFlip = (F: number) => Math.PI * smooth((F - 184) / 24);
export const tugLift = (F: number) => 2.2 * Math.sin(Math.PI * clamp((F - 176) / 40));
/** the wave wall: rises behind the tug (z −) from f160, crests over it at f192 */
export const waveK = (F: number) => clamp((F - 158) / 40);

// ---------- D · the seabed (metres; sand at y 0; the wreck lies hull-up around the origin, bow +x) ----------
export const WRECK_REST_Y = 3.25;
/** the hull sinks from 26 m above and lands at f272 */
export const wreckY = (F: number) => F >= 272 ? WRECK_REST_Y : WRECK_REST_Y + 26 * (1 - smooth((F - 214) / 58)) ** 1.0;
export const wreckRoll = (F: number) => Math.PI + (F < 272 ? 0.25 * (1 - smooth((F - 214) / 58)) : 0.02 * Math.exp(-(F - 272) / 10) * Math.sin((F - 272) * 0.8));
/** the two divers come down on the wreck's port side (z +) from f827 */
export const DIVERS = [{ x: -1.2, z: 3.4, y0: 9.5, y1: 3.0, f0: 827 }, { x: 1.4, z: 4.2, y0: 11.0, y1: 4.2, f0: 832 }];

// ---------- E · the decompression bell (metres; a vertical cylinder, floor at y 0) ----------
export const BELL = { r: 1.1, h: 2.3, bench: { y: 0.45, depth: 0.42 } };
/** Harrison sits on the bench at the back of the bell (angle 0 = +z towards the camera) */
export const SEAT = { x: 0.05, z: -0.8 };   // over the middle of the bench (radius 0.66-1.08 m), the back 10+ cm off the wall
/** the hatch: on the wall at angle HATCH_A (rad from +z, towards +x); swings shut f1046 → slam at f1058 */
export const HATCH_A = 1.05, hatchOpen = (F: number) => 1.5 * (1 - smooth((F - 1046) / 12));

// ---------- the shot list (production sheet rows → shots) ----------
export type Shot = { pos: V3n; target: V3n; fov: number; roll: number };
export type ShotDef = { f0: number; set: SetId; cam: (F: number) => Shot; note: string };
const lerp3 = (a: V3n, b: V3n, t: number): V3n => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export function clamp(x: number, a = 0, b = 1) { return Math.min(b, Math.max(a, x)); }
export function smooth(x: number) { const t = clamp(x); return t * t * (3 - 2 * t); }
/** a push from a to b over [f0, f1] that never stops: eased in, linear-ish out, plus a slow sway (the checker fails a dead camera) */
const move = (F: number, f0: number, f1: number, a: { pos: V3n; target: V3n; fov: number }, b: { pos: V3n; target: V3n; fov: number }, roll = 0, sway = 0.02): Shot => {
  const k = clamp((F - f0) / (f1 - f0)), e = k * (1.25 - 0.25 * k), pos = lerp3(a.pos, b.pos, e), target = lerp3(a.target, b.target, e);
  pos[0] += sway * Math.sin(F * 0.09); pos[1] += sway * 0.6 * Math.sin(F * 0.13 + 1);
  return { pos, target, fov: a.fov + (b.fov - a.fov) * e, roll };
};

export const SHOTS: ShotDef[] = [
  // rows 1-2 · the slam, the bolt, then the lurch: ONE move (push to the porthole, then drop low as the corridor tips)
  { f0: 0, set: "corridor", note: "rows 1-2: slam f4, wheel macro f30, lurch f45", cam: (F) => F < 40
      ? move(F, 0, 40, { pos: [0.55, 1.45, 0.62], target: [0.0, 1.35, -0.75], fov: 80 }, { pos: [0.12, 1.3, -0.05], target: [0.0, 1.2, -0.75], fov: 74 }, 0, 0.012)
      : move(F, 40, 70, { pos: [0.12, 1.3, -0.05], target: [0.0, 1.2, -0.75], fov: 74 }, { pos: [1.2, 0.55, 0.45], target: [-1.6, 1.0, -0.4], fov: 95 }, -6 * smooth((F - 44) / 16), 0.02) },
  // row 3 · the crew splash past the lens; through the porthole he shakes his head
  { f0: 70, set: "corridor", note: "row 3: crew run past, Harrison in the porthole", cam: (F) => move(F, 70, 140, { pos: [0.5, 1.5, 0.68], target: [0.0, 1.45, -0.75], fov: 80 }, { pos: [0.3, 1.5, 0.58], target: [0.0, 1.45, -0.75], fov: 74 }, -3) },
  // rows 4-5 · night sea, the wave, the flip
  { f0: 140, set: "sea", note: "rows 4-5: tug on the swell, flip f193", cam: (F) => move(F, 140, 220, { pos: [-13, 2.2, 14], target: [0, 2.5, 0], fov: 100 }, { pos: [-9, 1.6, 10.5], target: [0, 3.2, 0], fov: 100 }, 18 * Math.sin(Math.PI * clamp((F - 184) / 36)), 0.15) },
  // row 6 · down on the seabed: the hull sinks into frame and lands at f272
  { f0: 220, set: "seabed", note: "row 6: hull lands f272", cam: (F) => move(F, 220, 304, { pos: [-9, 1.2, 12], target: [0, 9, 0], fov: 95 }, { pos: [-7.5, 1.0, 9.5], target: [0, 3.0, 0], fov: 90 }, 0, 0.05) },
  // rows 7-8 · the washroom: close on his face, pull back to the whole room; the bulb dies f391; push back in
  { f0: 304, set: "washroom", note: "rows 7-8: face → wide f348 → bulb dies f391", cam: (F) => F < 360
      ? move(F, 304, 360, { pos: [0.3, 1.86, 0.45], target: [0.2, 1.84, -0.4], fov: 74 }, { pos: [0.22, 1.66, 1.45], target: [0.3, 1.66, -0.55], fov: 87.7 }, 0, 0.012)
      : move(F, 360, 464, { pos: [0.22, 1.66, 1.45], target: [0.3, 1.66, -0.55], fov: 87.7 }, { pos: [0.24, 1.72, 0.7], target: [0.22, 1.8, -0.45], fov: 80 }, 0, 0.015) },
  // row 9 · under water, along the door's seal
  { f0: 464, set: "washroom", note: "row 9: door seal macro under water", cam: (F) => move(F, 464, 492, { pos: [-0.85, 0.95, 0.75], target: [-1.3, 0.85, 0.3], fov: 80 }, { pos: [-0.9, 0.9, 0.55], target: [-1.3, 0.8, 0.2], fov: 78 }, 0, 0.01) },
  // row 10 · the cross-section: outside the room, the front wall cut away
  { f0: 492, set: "washroom", note: "row 10: cut-away, air pocket f548", cam: (F) => move(F, 492, 600, { pos: [0.1, 1.2, 4.6], target: [0.0, 1.25, 0], fov: 80 }, { pos: [0.15, 1.9, 3.7], target: [0.05, 1.9, 0], fov: 78 }, 0, 0.02) },
  // row 11 · time jump (dip at f600): the balance, mattress macro on "balanced"
  { f0: 600, set: "washroom", note: "row 11: three days, balanced", cam: (F) => move(F, 600, 706, { pos: [-0.75, 1.8, 1.25], target: [0.3, 1.66, -0.45], fov: 87.7 }, { pos: [-0.5, 1.7, 1.05], target: [0.15, 1.58, -0.45], fov: 84 }, 1.5) },
  // row 12 · tight on his face; the fish passes his nose at f739
  { f0: 706, set: "washroom", note: "row 12: fish f739", cam: (F) => move(F, 706, 752, { pos: [0.8, 1.86, 0.05], target: [0.2, 1.8, -0.36], fov: 76 }, { pos: [0.72, 1.86, -0.02], target: [0.2, 1.8, -0.36], fov: 74 }, 0, 0.008) },
  // row 13 · the clock, then a whip to him (fast sweep f800-808, continuous)
  { f0: 752, set: "washroom", note: "row 13: clock spins, whip f800-808", cam: (F) => {
      const A = { pos: [0.78, 2.05, -0.3] as V3n, target: [0.55, 2.15, -1.0] as V3n, fov: 76 }, B = { pos: [0.74, 2.12, -0.45] as V3n, target: [0.55, 2.15, -1.0] as V3n, fov: 74 };
      const C = { pos: [0.52, 2.0, 0.6] as V3n, target: [0.22, 1.8, -0.4] as V3n, fov: 80 }, Dd = { pos: [0.4, 1.9, 0.4] as V3n, target: [0.22, 1.8, -0.4] as V3n, fov: 78 };
      if (F < 800) return move(F, 752, 800, A, B, 0, 0.006);
      const end = move(800, 752, 800, A, B, 0, 0.006), start = move(808, 808, 827, C, Dd, 0, 0.01);
      if (F < 808) { const k = smooth((F - 800) / 8); return { pos: lerp3(end.pos, start.pos, k), target: lerp3(end.target, start.target, k), fov: end.fov + (start.fov - end.fov) * k, roll: 0 }; }
      return move(F, 808, 827, C, Dd, 0, 0.01); } },
  // row 14 · outside: the divers descend on the wreck with yellow flashlights
  { f0: 827, set: "seabed", note: "row 14: divers", cam: (F) => move(F, 827, 893, { pos: [-6, 0.8, 11], target: [0, 4.5, 2], fov: 95 }, { pos: [-4.5, 2.2, 9.5], target: [0, 4.2, 2.5], fov: 90 }, 0, 0.04) },
  // row 15 · inside, dark: the beam finds him; the hand grabs the glove at f967; the diver jerks back (one continuous move)
  { f0: 893, set: "washroom", note: "row 15: beam, grab f967", cam: (F) => {
      const A = { pos: [0.95, 1.85, 1.55] as V3n, target: [-0.12, 1.65, 0.0] as V3n, fov: 87.7 }, B = { pos: [0.85, 1.8, 1.3] as V3n, target: [-0.12, 1.63, 0.02] as V3n, fov: 84 };
      if (F < 970) return move(F, 893, 970, A, B, 0, 0.012);
      const b = move(970, 893, 970, A, B, 0, 0.012); return move(F, 970, 1030, { pos: b.pos, target: b.target, fov: b.fov }, { pos: [0.95, 1.84, 1.5], target: [-0.12, 1.64, 0.02], fov: 86 }, 0, 0.012); } },
  // row 16 · the bell: relief; the hatch slams like the door at f0 (the loop)
  { f0: 1030, set: "bell", note: "row 16: bell, hatch slam f1058", cam: (F) => move(F, 1030, 1062, { pos: [-0.5, 1.2, 0.62], target: [0.1, 1.0, -0.5], fov: 84 }, { pos: [-0.5, 1.3, 0.45], target: [0.42, 1.1, -0.15], fov: 82 }, 0, 0.01) },
];
/** the shot at frame F */
export const shotAt = (F: number) => { let s = SHOTS[0]; for (const d of SHOTS) if (F >= d.f0) s = d; return s; };
/** corridor shots are written in the tilting room's own space (so the camera never leaves the room); the horizon stays world-level, so the room reads tilted */
const rotX = (p: V3n, a: number): V3n => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
export const camAt = (F: number): Shot => { const d = shotAt(F), s = d.cam(F);
  if (d.set !== "corridor") return s; const a = corrTilt(F); return { ...s, pos: rotX(s.pos, a), target: rotX(s.target, a) }; };
/** the declared cuts (camera jumps allowed) and fast sweeps */
export const CUTS = SHOTS.slice(1).map((s) => s.f0);
export const SWEEPS = [{ f0: 800, f1: 808 }];
/** the washroom shots where the front wall is cut away (row 10) */
export const cutaway = (F: number) => F >= 492 && F < 600;
/** time-jump dip to dark (row 11): opacity of a navy overlay */
export const dip = (F: number) => Math.max(0, 1 - Math.abs(F - 600) / 4) * (F >= 596 && F <= 604 ? 1 : 0);
export { ROOM, WATER_Y, HARRISON_AT };
