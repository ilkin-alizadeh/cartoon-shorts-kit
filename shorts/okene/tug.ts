// The Air Pocket · THE TUG "JASCON-4": a small sea-going tug, built once and used twice (afloat in set B, upside down on the seabed in set D).
// Local metres: x along the hull (bow +x), y up from the keel, z to starboard. Length 9 m, beam 3.2 m.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { flatPaint, paintedMetal } from "../../kit/painted_wood";
import { inkOutline } from "../../kit/ink";
import { signMat } from "./washroom";

export const TUG = { L: 9, B: 3.2, keelToDeck: 2.1 };

/** windows: lit = 0..1 (warm cabin light; 0 = dark wreck) */
export const buildTug = (o: { lit?: number; wreck?: boolean } = {}) => {
  const g = new THREE.Group(), A = new Builder(), L = TUG.L, B = TUG.B, D = TUG.keelToDeck;
  const red = flatPaint(o.wreck ? "#7a3a30" : "#b8392b", 0.7), black = flatPaint(o.wreck ? "#2a3038" : "#1e2430", 0.6), white = flatPaint(o.wreck ? "#9aa3a6" : "#eef0ec", 0.5);
  const orange = flatPaint(o.wreck ? "#8a5a32" : "#f08a24", 0.5), rail = paintedMetal(o.wreck ? "#5e666c" : "#d8dde2"), tyre = flatPaint("#16181c", 0.9);
  // hull: stacked slices that narrow towards the bow (a tug's blunt bow) and rise a little at the stern
  const N = 10;
  for (let i = 0; i < N; i++) { const t = i / (N - 1), x = -L / 2 + t * L * 0.98, w = B * (t > 0.7 ? 1 - 1.6 * (t - 0.7) ** 1.5 : 1), lo = 0.35 * (1 - t) ** 3;
    A.box(L / N + 0.05, D * 0.55, Math.max(0.6, w * 0.92), red, x, lo + D * 0.28, 0, 0.12);         // below the waterline (antifouling red)
    A.box(L / N + 0.05, D * 0.5, Math.max(0.7, w), black, x, lo + D * 0.78, 0, 0.12); }              // topsides
  A.box(L * 0.97, 0.08, B * 0.98, white, 0, D * 1.04, 0, 0.02);                                     // white sheer stripe / deck edge
  // fenders: old tyres along the sides
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) A.put(new THREE.TorusGeometry(0.22, 0.09, 8, 14), tyre, [-L / 2 + 1.2 + i * 1.3, D * 0.75, s * (B / 2 + 0.05)], [0, 0, 0]);
  A.put(new THREE.TorusGeometry(0.35, 0.14, 8, 16), tyre, [L / 2 - 0.05, D * 0.8, 0], [0, Math.PI / 2, 0]);
  // wheelhouse (two decks) with windows, mast, funnel
  A.box(3.4, 1.4, 2.4, white, 0.3, D + 0.75, 0, 0.06); A.box(2.4, 1.2, 2.1, white, 0.6, D + 2.05, 0, 0.06); A.box(2.7, 0.1, 2.4, black, 0.6, D + 2.7, 0, 0.02);
  A.box(0.4, 1.3, 0.5, orange, -1.6, D + 1.85, 0, 0.06); A.box(0.42, 0.25, 0.52, black, -1.6, D + 2.6, 0, 0.03);
  A.cyl(0.05, 2.6, rail, 0.6, D + 4.0, 0); A.box(0.06, 0.06, 1.2, rail, 0.6, D + 4.6, 0, 0);
  for (const s of [-1, 1]) A.box(L * 0.8, 0.05, 0.05, rail, -0.3, D + 0.6, s * (B / 2 - 0.08), 0);
  A.cyl(0.3, 0.5, orange, -3.3, D + 0.35, 0);                                                         // towing bitt
  g.add(A.done());
  // windows (emissive when lit) and the name on both bows
  const lit = o.lit ?? 0, wm = new THREE.MeshStandardMaterial({ color: lit ? "#ffd27a" : "#1d2a3a", emissive: new THREE.Color(lit ? "#ffb040" : "#000000"), emissiveIntensity: 1.6 * lit, roughness: 0.3 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.45), wm); w.position.set(-0.5 + i * 0.75, D + 2.1, s * 1.06); w.rotation.y = s > 0 ? 0 : Math.PI; g.add(w); }
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), wm); w.position.set(1.81, D + 2.1, 0); w.rotation.y = Math.PI / 2; g.add(w); }
  const nm = signMat("JASCON-4", { bg: o.wreck ? "#2a3038" : "#1e2430", fg: o.wreck ? "#9aa3a6" : "#ffffff", e: o.wreck ? 0.3 : 0.9, w: 640, h: 140 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 0.02), nm); p.position.set(L / 2 - 1.9, D * 0.82, s * (B / 2 - 0.02)); p.rotation.y = s > 0 ? 0 : Math.PI; g.add(p); }
  // mast lights (only when afloat)
  const lamps: THREE.Mesh[] = [];
  if (!o.wreck) for (const [c, y] of [["#ffffff", D + 5.2], ["#ff3b30", D + 4.8]] as [string, number][]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2), toneMapped: false })); m.position.set(0.6, y, 0); g.add(m); lamps.push(m); }
  g.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  inkOutline(g, { width: 0.03, min: 1, max: 3 });
  return { g, lamps };
};
