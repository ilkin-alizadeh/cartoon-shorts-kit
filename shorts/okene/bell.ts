// The Air Pocket · SET E: inside the decompression bell (row 16). A steel cylinder (r 1.1 m), a bench at the back where Harrison sits,
// two portholes, gauges, a warm lamp; the round hatch swings shut and slams at f1058 (the loop back to the door slam at f0).
// The "diagram": painted 3D arrows outside the porthole (the sea pushing in) against arrows inside (the air pushing back). No text.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { inkOutline } from "../../kit/ink";
import { flatPaint, paintedMetal } from "../../kit/painted_wood";
import { applySiteLight, type Lamp } from "../../kit/character/paint";
import { signMat, plate } from "./washroom";
import { BELL, HATCH_A, hatchOpen } from "./places";
import { D_SCALE } from "./layout";

type T3 = [number, number, number];
export const BELL_LAMP: T3 = [0.0, 2.05, 0.1];
/** a point on the inner wall at angle a (rad from +z towards +x) and height y, pulled in by `inset` */
export const wallAt = (a: number, y: number, inset = 0): T3 => [(BELL.r - inset) * Math.sin(a), y, (BELL.r - inset) * Math.cos(a)];

export const mountBell = () => {
  const root = new THREE.Group(), { r, h } = BELL;
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), new THREE.MeshStandardMaterial({ color: "#e8d9a8", roughness: 0.55, side: THREE.BackSide }));
  shell.position.y = h / 2; shell.receiveShadow = true; root.add(shell);
  const A = new Builder(), steel = paintedMetal("#7d8a9c"), dark = flatPaint("#2a3140", 0.6), bench = flatPaint("#3d6fa3", 0.6), brass = paintedMetal("#d9a441", { rough: 0.3, metal: 0.5 }), red = flatPaint("#d23a2c", 0.5);
  A.cyl(r, 0.06, flatPaint("#55606e", 0.8), 0, 0.03, 0, [0, 0, 0], 48); A.cyl(r, 0.06, steel, 0, h, 0, [0, 0, 0], 48);
  // ribs (rings) and rivets
  for (const y of [0.35, 1.25, 2.05]) A.put(new THREE.TorusGeometry(r - 0.02, 0.03, 8, 48), steel, [0, y, 0], [Math.PI / 2, 0, 0]);
  // the bench: a curved run of slats along the back half
  for (let i = -6; i <= 6; i++) { const a = Math.PI + i * 0.13, p = wallAt(a, BELL.bench.y, BELL.bench.depth / 2 + 0.02); A.box(0.15, 0.05, BELL.bench.depth, bench, p[0], p[1], p[2], 0.01, [0, a, 0]);
    const q = wallAt(a, BELL.bench.y / 2, 0.12); A.box(0.05, BELL.bench.y, 0.05, steel, q[0], q[1], q[2], 0.005); }
  // portholes (left and right of the bench) with blue water behind; gauges; pipes
  const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#2f78d8").multiplyScalar(1.2), toneMapped: false });
  for (const a of [Math.PI - 0.95, Math.PI + 0.95]) { const p = wallAt(a, 1.35, 0.01); A.put(new THREE.TorusGeometry(0.17, 0.035, 10, 28), brass, p, [0, a, 0]);
    const g = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), glowM); g.position.set(...wallAt(a, 1.35, 0.005)); g.rotation.y = a + Math.PI; root.add(g); }
  for (const [a, y] of [[-0.6, 1.6], [-0.35, 1.6]] as [number, number][]) { const p = wallAt(Math.PI + a, y, 0.02); A.cyl(0.08, 0.04, brass, p[0], p[1], p[2], [Math.PI / 2, Math.PI + a, 0], 20);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.065, 20), flatPaint("#f6f3e8", 0.4)); f.position.set(...wallAt(Math.PI + a, y, 0.045)); f.rotation.y = a; root.add(f); }
  A.cyl(0.03, h, red, ...wallAt(Math.PI + 0.45, h / 2, 0.05)); A.cyl(0.025, h, steel, ...wallAt(Math.PI + 0.5, h / 2, 0.05));
  // the lamp (warm) in a cage on the ceiling
  A.cyl(0.12, 0.05, steel, BELL_LAMP[0], h - 0.03, BELL_LAMP[2]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd08a").multiplyScalar(2.2), toneMapped: false })); bulb.position.set(...BELL_LAMP); root.add(bulb);
  // the hatch frame on the wall (front-right) and a sign over the bench
  const hp = wallAt(HATCH_A, 1.05, 0.0); A.put(new THREE.TorusGeometry(0.42, 0.06, 10, 32), steel, hp, [0, HATCH_A, 0]);
  plate(root, signMat("DECOMPRESSION", { bg: "#f2c230", fg: "#20160a", e: 0.6 }), 0.6, 0.13, wallAt(Math.PI, 1.95, 0.02));
  root.children[root.children.length - 1].rotation.y = 0;
  root.add(A.done());
  // the hatch: a round steel door hinged on its left edge, with a wheel; swings shut f1046-1058
  const hatch = new THREE.Group(); { const hinge = wallAt(HATCH_A - 0.38, 1.05, 0.02); hatch.position.set(...hinge); hatch.rotation.y = HATCH_A; root.add(hatch);
    const H = new Builder(); H.cyl(0.41, 0.07, dark, 0.41, 0, 0, [Math.PI / 2, 0, 0], 32); H.put(new THREE.TorusGeometry(0.14, 0.02, 8, 24), red, [0.41, 0, -0.06]);
    for (let i = 0; i < 3; i++) H.cyl(0.01, 0.28, red, 0.41, 0, -0.06, [0, 0, i * Math.PI / 3]); hatch.add(H.done()); }
  // the pressure "diagram": blue arrows outside the right porthole pointing in, white arrows inside pointing out (painted, no text)
  const arrows = new THREE.Group(); root.add(arrows);
  const arrow = (color: string, from: T3, dir: T3, len: number) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len * 0.7, 8), m); sh.position.y = len * 0.35; g.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.035, len * 0.3, 10), m); hd.position.y = len * 0.85; g.add(hd);
    g.position.set(...from); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()); arrows.add(g); return g; };
  const pa = Math.PI + 0.95, pin = wallAt(pa, 1.35, 0.02), n: T3 = [-Math.sin(pa), 0, -Math.cos(pa)];
  for (const dy of [-0.08, 0, 0.08]) { arrow("#5aa8ff", [pin[0] - n[0] * 0.25, pin[1] + dy, pin[2] - n[2] * 0.25], n, 0.18); arrow("#ffffff", [pin[0] + n[0] * 0.25, pin[1] + dy, pin[2] + n[2] * 0.25], [-n[0], 0, -n[2]], 0.18); }
  inkOutline(hatch, { width: 0.008, min: 0.8, max: 2.2 });
  const lamp = new THREE.PointLight("#ffd29a", 1.6, 0, 2); lamp.position.set(BELL_LAMP[0], BELL_LAMP[1] - 0.1, BELL_LAMP[2]); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; root.add(lamp);
  root.add(new THREE.HemisphereLight("#a8c0e8", "#4a3a2a", 0.6));
  const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); root.add(chars);
  return { root, chars, hatch, fog: new THREE.Fog(new THREE.Color("#2a3448"), 3, 10), background: new THREE.Color("#2a3448"),
    update: (F: number) => { hatch.rotation.y = HATCH_A + hatchOpen(F); arrows.children.forEach((a, i) => { a.scale.setScalar(0.85 + 0.15 * Math.sin(F * 0.3 + i)); }); },
    siteLight: (group: THREE.Object3D) => { const p = group.worldToLocal(new THREE.Vector3(...BELL_LAMP));
      const lamps: Lamp[] = [{ pos: [p.x, p.y, p.z], color: "#ffd29a", strength: 0.6, reach: 3 / D_SCALE }];
      applySiteLight(group, { color: "#fff0dc", ambient: "#c2cbe4", lamps }); },
  };
};
