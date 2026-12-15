// The Air Pocket · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
// The scene and the checkers (checks.ts) read the SAME numbers.
// Set C, the upside-down crew washroom. Metres: x across (left wall −1.3, right wall +1.3), y up from the old ceiling (now the bottom),
// z from the back wall (−1.0) to the front wall (+1.6). Characters work in D (head width): 1 D = D_SCALE m, their group stands on the crate top.

export const FPS = 30, WIDTH = 1080, HEIGHT = 1920;
/** the voice: 35.40 s (audio/voice_en.wav) */
export const FRAMES = 1062;
export const D_SCALE = 0.5;
export const m2D = (m: number) => m / D_SCALE;

// ---------- the room ----------
export const ROOM = { x0: -1.3, x1: 1.3, y0: 0, y1: 2.62, z0: -1.0, z1: 1.6 };
/** water surface: the air pocket above it is ROOM.y1 − WATER_Y = 1.22 m = 4 ft */
export const WATER_Y = 1.4;
export const POCKET_M = ROOM.y1 - WATER_Y;

/** a box by its centre and its full size (m) */
export type Box = { c: [number, number, number]; s: [number, number, number] };
/** the crate he stands on, under water (top at y 0.45) */
export const CRATE: Box = { c: [0.25, 0.225, -0.35], s: [0.7, 0.45, 0.5] };
export const CRATE_TOP = CRATE.c[1] + CRATE.s[1] / 2;
/** the upturned vanity on the right wall: the counter's (old top) face now looks DOWN, at y = SINK_Y */
export const SINK_Y = ROOM.y1 - 0.85;
export const COUNTER: Box = { c: [1.05, SINK_Y + 0.025, -0.6], s: [0.5, 0.05, 0.74] };
export const VANITY: Box = { c: [1.07, (SINK_Y + 0.05 + ROOM.y1) / 2, -0.6], s: [0.46, ROOM.y1 - SINK_Y - 0.05, 0.7] };
/** the toilet hangs from the top, back-left */
export const TOILET: Box = { c: [-0.4, ROOM.y1 - 0.23, -0.68], s: [0.42, 0.46, 0.62] };
/** steel door on the left wall (hangs upside down): z from 0.05 to 0.85, y from 0.62 to the top */
export const DOOR = { z0: 0.05, z1: 0.85, y0: ROOM.y1 - 2.0, y1: ROOM.y1, x: ROOM.x0 };
/** floating mattress, half in the water */
export const MATTRESS: Box = { c: [-0.55, WATER_Y - 0.01, -0.12], s: [1.1, 0.12, 0.62] };
export const MATTRESS_TOP = MATTRESS.c[1] + MATTRESS.s[1] / 2;
/** the mattress rides the ripples: 8 mm up and down, slow (m, added to its centre) */
export const mattressBob = (F: number) => 0.008 * Math.sin((F / 30) * 2 * Math.PI * 0.35);
/** porthole under water (back wall); the amber battery lantern hangs on a cable from the top (old floor), in front of his face */
export const PORTHOLE = { x: -0.5, y: 1.12, r: 0.2 };
export const LAMP = { pos: [0.02, 2.17, 0.12] as [number, number, number] };
/** wall clock, upside down, in the air (back wall) */
export const CLOCK = { x: 0.55, y: 2.15, r: 0.17 };

// ---------- Harrison ----------
/** where he stands on the crate (x, z, m) */
export const HARRISON_AT: [number, number] = [0.22, -0.36];

// ---------- timing (frames, from words_en.json) ----------
export const ROWS = { washroom: [304, 828] as [number, number], pitchBlack: 391, freezing: 413, air: 548, three: 607, darkness: 739, oxygen: 776 };
/** the frame of the checkpoint 3 still (row 10, "air pocket") */
export const STILL_FRAME = 560;

// ---------- camera ----------
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
const lerp3 = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as [number, number, number];
/** washroom camera (set C, f304-828): just above the water line in the front-right corner, a slow push towards him with a small arc.
 *  Placeholder for set approval: the row-by-row cuts of the production sheet come in step 6. */
export const washCam = (F: number): Shot => {
  const [a, b] = ROWS.washroom, k = Math.min(1, Math.max(0, (F - a) / (b - a))), e = k * (1.15 - 0.15 * k);
  const pos = lerp3([0.22, 1.66, 1.45], [0.14, 1.62, 1.02], e); pos[0] += 0.08 * Math.sin(Math.PI * e);
  // the camera rides the ripples at the water line: a 2 cm bob and a slow sway, so it never stands still
  pos[1] += 0.02 * Math.sin(F * 0.11); pos[0] += 0.015 * Math.sin(F * 0.047 + 1);
  const target = lerp3([0.3, 1.66, -0.55], [0.3, 1.72, -0.45], e);
  return { pos, target, fov: 87.7 - 6 * e, roll: 1.0 * Math.sin(k * Math.PI * 2) };
};
