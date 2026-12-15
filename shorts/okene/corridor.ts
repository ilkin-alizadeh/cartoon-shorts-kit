// The Air Pocket · SET A: the ship corridor outside the crew washroom, tilting as the tug goes over (rows 1-3).
// Metres (places.ts CORR): x along the corridor, y up from the deck, z across; the washroom door is in the back wall (z = −0.75).
// The room tilts (roll about x) while the water stays level in the world: it runs deeper on the low side.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { inkOutline } from "../../kit/ink";
import { flatPaint, paintedMetal } from "../../kit/painted_wood";
import { applySiteLight, type Lamp } from "../../kit/character/paint";
import { signMat, plate, canvas, tex, tiles } from "./washroom";
import { CORR, CDOOR, BEHIND, corrTilt, doorOpen, wheelTurn } from "./places";
import { D_SCALE } from "./layout";

type T3 = [number, number, number];
export const CORR_LAMPS: T3[] = [[-3.2, 2.0, 0], [-0.9, 2.0, 0], [1.6, 2.0, 0]];
/** the warm lamp in the upright washroom behind the door (lights Harrison's face through the porthole) */
export const BEHIND_LAMP: T3 = [0.35, 2.0, BEHIND.z + 0.1];

export const mountCorridor = () => {
  const root = new THREE.Group(), room = new THREE.Group(); root.add(room);
  const { x0, x1, z0, z1, h } = CORR, L = x1 - x0, cx = (x0 + x1) / 2;
  const A = new Builder();
  const wallM = flatPaint("#cfd8c4", 0.6), lowM = flatPaint("#4e7d6a", 0.55), steel = paintedMetal("#6d7f99"), deckM = flatPaint("#7a4b3a", 0.8), red = flatPaint("#d23a2c", 0.5), pipe = paintedMetal("#a8b3c2");
  // shell: green lower band, cream upper wall, painted steel deck with a non-slip pattern, ceiling with beams
  // the back wall (z0) has the doorway cut out of it: [dx0, dx1] up to dh
  const dx0 = CDOOR.hinge - 0.08, dx1 = CDOOR.hinge + CDOOR.w + 0.08, dh = CDOOR.h + 0.1;
  for (const z of [z0, z1]) { const s = z < 0 ? 1 : -1, zz = z - s * 0.03;
    const span = (xa: number, xb: number, ya: number, yb: number, m: THREE.Material) => { if (xb - xa > 0.001 && yb - ya > 0.001) A.box(xb - xa, yb - ya, 0.06, m, (xa + xb) / 2, (ya + yb) / 2, zz, 0.01); };
    const band = (ya: number, yb: number, m: THREE.Material) => { if (z === z0) { span(x0, dx0, ya, yb, m); span(dx1, x1, ya, yb, m); span(dx0, dx1, Math.max(ya, dh), yb, m); } else span(x0, x1, ya, yb, m); };
    band(0, 0.9, lowM); band(0.9, h, wallM);
    if (z === z0) { A.box(dx0 - x0, 0.05, 0.05, steel, (x0 + dx0) / 2, 0.92, z + s * 0.01, 0.01); A.box(x1 - dx1, 0.05, 0.05, steel, (dx1 + x1) / 2, 0.92, z + s * 0.01, 0.01); }
    else A.box(L, 0.05, 0.05, steel, cx, 0.92, z + s * 0.01, 0.01); }
  A.box(0.06, h, z1 - z0, wallM, x0, h / 2, 0, 0.01);
  { const c = canvas(256, 256), g = c.getContext("2d")!; g.fillStyle = "#7a4b3a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#8d5a46"; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((i + j) % 2) g.fillRect(i * 16 + 4, j * 16 + 6, 9, 3);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(L, z1 - z0), new THREE.MeshStandardMaterial({ map: tex(c, [L / 0.8, (z1 - z0) / 0.8]), roughness: 0.8 })); deck.rotation.x = -Math.PI / 2; deck.position.set(cx, 0, 0); deck.receiveShadow = true; room.add(deck); }
  A.box(L, 0.05, z1 - z0, flatPaint("#e9ecdf", 0.7), cx, h, 0, 0);
  for (let x = x0 + 0.6; x < x1; x += 1.2) A.box(0.12, 0.14, z1 - z0, steel, x, h - 0.07, 0, 0.01);
  A.cyl(0.05, L, pipe, cx, h - 0.25, z0 + 0.12, [0, 0, Math.PI / 2]); A.cyl(0.035, L, red, cx, h - 0.4, z0 + 0.1, [0, 0, Math.PI / 2]);
  void deckM;
  // the door frame (the door itself swings, built below) and the stairs up at the far end
  const fw = CDOOR.w + 0.14, fx = CDOOR.hinge + CDOOR.w / 2;
  A.box(0.07, CDOOR.h + 0.1, 0.1, steel, CDOOR.hinge - 0.04, (CDOOR.h + 0.1) / 2, z0 + 0.02, 0.01); A.box(0.07, CDOOR.h + 0.1, 0.1, steel, CDOOR.hinge + CDOOR.w + 0.04, (CDOOR.h + 0.1) / 2, z0 + 0.02, 0.01);
  A.box(fw, 0.08, 0.1, steel, fx, CDOOR.h + 0.06, z0 + 0.02, 0.01); A.box(fw, 0.12, 0.1, steel, fx, 0.06, z0 + 0.02, 0.01);   // sill
  for (let i = 0; i < 8; i++) A.box(0.28, 0.06, z1 - z0 - 0.2, steel, x1 - 0.9 + i * 0.12, 0.2 + i * 0.24, 0, 0.01);
  A.cyl(0.03, 2.3, pipe, x1 - 0.5, 1.2, z1 - 0.15, [0, 0, -0.95]);
  // the room behind the door (upright washroom, seen only through the porthole and the gap): tiles + its own warm lamp
  const bw = 1.8, bd = BEHIND.depth, bz = z0 - bd / 2;
  const bt = tex(tiles({ n: 4, m: 4, a: "#e6dcc6", grout: "#a49e90", seed: 5 }), [bw / 0.6, h / 0.6]);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(bw, h), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.4 })); backWall.position.set(0, h / 2, z0 - bd); room.add(backWall);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(bd, h), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.4 })); w.position.set(s * bw / 2, h / 2, bz); w.rotation.y = -s * Math.PI / 2; room.add(w); }
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(bw, bd), new THREE.MeshStandardMaterial({ map: tex(tiles({ n: 8, m: 8, a: "#d8e0da", b: "#2a7a74", grout: "#6a756e", checker: true, seed: 9 }), [bw / 0.8, bd / 0.8]), roughness: 0.4 }));
    f.rotation.x = -Math.PI / 2; f.position.set(0, 0.002, bz); room.add(f); }
  A.box(bw, 0.05, bd, flatPaint("#e9ecdf", 0.7), 0, h, bz, 0);
  A.box(0.4, 0.06, 0.3, flatPaint("#f6f6f2", 0.2), -0.55, 0.85, z0 - bd + 0.2, 0.02);   // the sink, upright, on the back wall
  // signs
  plate(room, signMat("GALLEY", { bg: "#1f3b6e", fg: "#f2e9d0", e: 0.6 }), 0.5, 0.15, [-3.4, 1.75, z0 + 0.012]);
  plate(room, signMat("EXIT", { bg: "#0f7a3c", fg: "#eaffef", e: 1.0 }), 0.4, 0.14, [x1 - 0.8, 2.0, z1 - 0.012], Math.PI);
  plate(room, signMat("NO SMOKING", { bg: "#f4f0e6", fg: "#c62a22", e: 0.5 }), 0.4, 0.13, [1.4, 1.6, z0 + 0.012]);
  room.add(A.done());

  // the DOOR: a group hinged at x = CDOOR.hinge, with its wheel, porthole and sign (swings into the washroom)
  const door = new THREE.Group(); door.position.set(CDOOR.hinge, 0, z0 - 0.02); room.add(door);
  const D2 = new Builder(), ds = paintedMetal("#5f7896", { rough: 0.45 }), rub = flatPaint("#1b1f2a", 0.8), brass = paintedMetal("#d9a441", { rough: 0.3, metal: 0.5 });
  // slab with a round hole for the porthole: four pieces around it
  const pw = CDOOR.w, py = CDOOR.port.y, pr = CDOOR.port.r + 0.03;
  D2.box(pw, py - pr, 0.06, ds, pw / 2, (py - pr) / 2, 0, 0.02); D2.box(pw, CDOOR.h - py - pr, 0.06, ds, pw / 2, py + pr + (CDOOR.h - py - pr) / 2, 0, 0.02);
  D2.box(pw / 2 - pr, 2 * pr, 0.06, ds, (pw / 2 - pr) / 2, py, 0, 0.01); D2.box(pw / 2 - pr, 2 * pr, 0.06, ds, pw - (pw / 2 - pr) / 2, py, 0, 0.01);
  D2.put(new THREE.TorusGeometry(CDOOR.port.r + 0.01, 0.03, 10, 28), brass, [pw / 2, py, 0.03]);
  { // the corners of the square hole: a plate with a round hole, so only the porthole is see-through
    const sh = new THREE.Shape(); sh.moveTo(-pr, -pr); sh.lineTo(pr, -pr); sh.lineTo(pr, pr); sh.lineTo(-pr, pr); sh.lineTo(-pr, -pr);
    const hole = new THREE.Path(); hole.absarc(0, 0, CDOOR.port.r, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false, curveSegments: 28 }); g.translate(pw / 2, py, -0.03); door.add(new THREE.Mesh(g, ds)); }
  D2.box(pw - 0.1, 0.04, 0.02, rub, pw / 2, 0.2, 0.035, 0.005);
  door.add(D2.done());
  const glass = new THREE.Mesh(new THREE.CircleGeometry(CDOOR.port.r, 28), new THREE.MeshStandardMaterial({ color: "#bfe0ff", transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false })); glass.position.set(pw / 2, py, 0); door.add(glass);
  const wheel = new THREE.Group(); wheel.position.set(pw / 2, CDOOR.wheelY, 0.09); door.add(wheel);
  { const W2 = new Builder(); W2.put(new THREE.TorusGeometry(0.16, 0.02, 10, 28), red); for (let i = 0; i < 3; i++) W2.cyl(0.011, 0.32, red, 0, 0, 0, [0, 0, i * Math.PI / 3]); W2.cyl(0.035, 0.08, steel, 0, 0, -0.04, [Math.PI / 2, 0, 0]); wheel.add(W2.done()); }
  plate(door, signMat("CREW WC", { bg: "#1f3b6e", fg: "#f2e9d0", e: 0.7 }), 0.36, 0.11, [pw / 2, 1.92 - 0.12, 0.035]);

  // swinging caged lamps (the living world) + the light they give
  const lamps = CORR_LAMPS.map((p, i) => { const pend = new THREE.Group(); pend.position.set(p[0], h, p[2]); room.add(pend);
    const B3 = new Builder(); B3.cyl(0.006, 0.25, rub, 0, -0.125, 0); B3.cyl(0.07, 0.04, steel, 0, -0.27, 0); for (let k = 0; k < 4; k++) B3.cyl(0.005, 0.14, steel, Math.cos(k * 1.57) * 0.055, -0.36, Math.sin(k * 1.57) * 0.055); pend.add(B3.done(false));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd08a").multiplyScalar(2.2), toneMapped: false })); bulb.position.y = -0.36; pend.add(bulb);
    const L1 = new THREE.PointLight("#ffcf8a", 1.1, 0, 2); L1.position.y = -0.4; if (i === 1) { L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); L1.shadow.bias = -0.002; } pend.add(L1);
    return pend; });
  const behindL = new THREE.PointLight("#ffd29a", 1.4, 0, 2); behindL.position.set(...BEHIND_LAMP); room.add(behindL);
  room.add(new THREE.HemisphereLight("#9fb4d8", "#3a2a24", 0.55));
  // ink on the props (not on the walls)
  inkOutline(door, { width: 0.008, min: 0.8, max: 2.2 });

  // the water: level in the WORLD (not tilted with the room), flowing along +x
  const wc = canvas(256, 256), wg = wc.getContext("2d")!; wg.fillStyle = "#1d6c8a"; wg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { wg.strokeStyle = `rgba(200,240,255,${0.25 + 0.3 * Math.random()})`; wg.lineWidth = 2 + 3 * Math.random(); wg.beginPath(); const y = Math.random() * 256, x = Math.random() * 256; wg.moveTo(x, y); wg.bezierCurveTo(x + 20, y - 6, x + 40, y + 6, x + 60, y); wg.stroke(); }
  const wt = tex(wc, [L / 1.0, 2]); const water = new THREE.Mesh(new THREE.PlaneGeometry(L, 5), new THREE.MeshStandardMaterial({ map: wt, transparent: true, opacity: 0.78, roughness: 0.1, metalness: 0.1, emissive: new THREE.Color("#0b3a52"), emissiveIntensity: 0.6, depthWrite: false }));
  water.rotation.x = -Math.PI / 2; water.renderOrder = 5; root.add(water);
  // splash drops (living) along the low wall
  const NS = 40, sg = new THREE.BufferGeometry(), sp = new Float32Array(NS * 3); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  root.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: "#d8f2ff", size: 0.02, transparent: true, opacity: 0.85 })));

  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.isInk) { m.receiveShadow = true; } });
  const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); room.add(chars);

  return { root, room, chars, door,
    fog: new THREE.Fog(new THREE.Color("#1c2a3e"), 4, 14), background: new THREE.Color("#1c2a3e"),
    update: (F: number) => {
      const t = F / 30, tilt = corrTilt(F);
      room.rotation.set(tilt, 0, 0); room.updateMatrixWorld(true);
      door.rotation.y = doorOpen(F); wheel.rotation.z = -wheelTurn(F);
      lamps.forEach((p, i) => { const amp = 0.08 + 0.22 * Math.min(1, Math.max(0, (F - 44) / 10)); p.rotation.set(-tilt + amp * Math.sin(t * 3.1 + i), 0, 0.05 * Math.sin(t * 2.3 + i)); });
      // water level: 12 cm on the low side of the tilted deck, rising slowly
      water.position.set(cx, CORR.water + 0.02 * (F / 140), -0.9); wt.offset.set(t * 1.4, 0);
      for (let i = 0; i < NS; i++) { const k = ((i * 0.618 + t * 1.3) % 1); sp[i * 3] = x0 + (i / NS) * L; sp[i * 3 + 1] = CORR.water + 0.25 * Math.sin(Math.PI * k); sp[i * 3 + 2] = -0.6 + 0.08 * Math.sin(i); }
      sg.attributes.position.needsUpdate = true;
    },
    /** the light on the characters: the warm lamp nearest to them (in the group's D space) */
    siteLight: (group: THREE.Object3D, behind: boolean) => {
      const at = (v: THREE.Vector3) => { const p = group.worldToLocal(v.clone()); return [p.x, p.y, p.z] as [number, number, number]; };
      const src = behind ? new THREE.Vector3(...BEHIND_LAMP) : new THREE.Vector3(...CORR_LAMPS[1]); room.localToWorld(src);
      const lamps: Lamp[] = [{ pos: at(src), color: "#ffcf8a", strength: 0.6, reach: 3 / D_SCALE }];
      applySiteLight(group, { color: "#fff0dc", ambient: "#b6c2dc", lamps });
    },
    /** a corridor-room point → world (for the face light) */
    toWorld: (p: T3) => room.localToWorld(new THREE.Vector3(...p)),
  };
};
