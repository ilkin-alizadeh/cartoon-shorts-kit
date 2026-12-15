// The Air Pocket · SET D: the seabed at ~30 m (rows 6 and 14). Sand ripples, rocks, swaying weed, a crab, a fish school, light from far above;
// the tug lands hull-up at f272 (sand cloud), later two divers come down with yellow flashlights.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { flatPaint } from "../../kit/painted_wood";
import { applySiteLight, type Lamp } from "../../kit/character/paint";
import { canvas, tex, shaftMat } from "./washroom";
import { buildTug } from "./tug";
import { wreckY, wreckRoll } from "./places";
import { D_SCALE } from "./layout";

export const mountSeabed = () => {
  const root = new THREE.Group();
  // sand: pale ripples painted by code
  { const c = canvas(512, 512), g = c.getContext("2d")!; g.fillStyle = "#c9b58a"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 40; i++) { g.strokeStyle = i % 2 ? "rgba(255,240,205,0.35)" : "rgba(120,96,60,0.25)"; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= 512; x += 16) { const y = i * 13 + 6 * Math.sin(x / 40 + i); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(90,70,50,${0.2 + 0.3 * ((i * 0.37) % 1)})`; g.beginPath(); g.arc((i * 97) % 512, (i * 211) % 512, 2 + (i % 3), 0, 7); g.fill(); }
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: tex(c, [30, 30]), roughness: 0.95 })); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; root.add(sand); }
  // rocks and weed
  const A = new Builder(), rockM = flatPaint("#55657a", 0.9), rockM2 = flatPaint("#6b6a5c", 0.9);
  const rocks: [number, number, number][] = [[-5, 7, 0.7], [-3.5, 9.5, 0.4], [4.5, 6, 0.9], [6, 2, 0.6], [-7, -2, 1.1], [2, 9, 0.35], [-2, 5.5, 0.3], [7.5, -4, 1.3]];
  rocks.forEach(([x, z, r], i) => A.put(new THREE.DodecahedronGeometry(r, 0), i % 2 ? rockM : rockM2, [x, r * 0.35, z], [i, i * 2, 0], [1.3, 0.7, 1]));
  root.add(A.done());
  const weedM = new THREE.MeshStandardMaterial({ color: "#2f8a5a", roughness: 0.7, side: THREE.DoubleSide }), weeds: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) { const h = 0.8 + ((i * 0.37) % 1) * 1.6, m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, h, 1, 6), weedM); m.geometry.translate(0, h / 2, 0);
    m.position.set(-8 + ((i * 0.618) % 1) * 16, 0, 3 + ((i * 0.414) % 1) * 9); m.userData.ph = i; root.add(m); weeds.push(m); }
  // the crab (it skitters away when the hull lands)
  const crab = new THREE.Group(); { const red = flatPaint("#d8452f", 0.5); const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 8), red); b.scale.set(1.3, 0.55, 1); crab.add(b);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 5), red); l.position.set(-0.1 + k * 0.1, -0.03, s * 0.17); l.rotation.x = s * 1.0; crab.add(l); }
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), red); c.position.set(0.22, 0.02, s * 0.1); crab.add(c); } } root.add(crab);
  // the wreck: the same tug, dark, hull-up
  const wreck = buildTug({ wreck: true }); root.add(wreck.g);
  // sand cloud when it lands (sprites growing from f272)
  const puffT = (() => { const c = canvas(128, 128), g = c.getContext("2d")!, gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(220,205,170,0.9)"); gr.addColorStop(1, "rgba(220,205,170,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return tex(c); })();
  const puffs = Array.from({ length: 14 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false })); s.userData.a = (i / 14) * Math.PI * 2; root.add(s); return s; });
  // light from far above: shafts, bubbles, a fish school
  const shafts = new THREE.Group(), sm = shaftMat(); (sm.color as THREE.Color).set("#9fd0ff");
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 30), sm); p.position.set(-6 + i * 3.2, 15, -2 + i); p.rotation.set(0, 0.4 * i, 0.12); p.scale.y = -1; shafts.add(p); }
  root.add(shafts);
  const NB = 120, bg = new THREE.BufferGeometry(), bp = new Float32Array(NB * 3); bg.setAttribute("position", new THREE.BufferAttribute(bp, 3));
  root.add(new THREE.Points(bg, new THREE.PointsMaterial({ color: "#d8f0ff", size: 0.08, transparent: true, opacity: 0.8, depthWrite: false })));
  const NF = 40, fg = new THREE.BufferGeometry(), fp = new Float32Array(NF * 3); fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
  root.add(new THREE.Points(fg, new THREE.PointsMaterial({ color: "#ffd84a", size: 0.16 })));
  // lights: blue light from above + a soft fill; the divers' flashlights are added by the scene
  const sun = new THREE.DirectionalLight("#7fb4ff", 1.6); sun.position.set(-6, 40, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 80 }); root.add(sun, sun.target);
  root.add(new THREE.HemisphereLight("#3f7fc0", "#2a2a24", 0.7));
  const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); root.add(chars);

  return { root, chars, wreck,
    fog: new THREE.Fog(new THREE.Color("#0d3460"), 3, 34), background: new THREE.Color("#0d3460"),
    update: (F: number) => {
      const t = F / 30;
      wreck.g.position.set(0, wreckY(F), 0); wreck.g.rotation.set(wreckRoll(F), 0.35, 0);
      weeds.forEach((m) => { m.rotation.set(0.25 * Math.sin(t * 1.1 + m.userData.ph), m.userData.ph, 0.15 * Math.sin(t * 0.8 + m.userData.ph)); });
      const run = Math.max(0, F - 274); crab.position.set(-3.0 - 0.06 * Math.min(run, 30), 0.1, 6.5 + 0.03 * Math.min(run, 30)); crab.rotation.y = 0.6 + 0.1 * Math.sin(t * 12);
      const pk = Math.max(0, F - 272);
      puffs.forEach((s, i) => { const a = s.userData.a, r = 2.5 + 0.08 * pk; s.visible = F >= 272 && F < 340; const op = Math.max(0, 1 - pk / 60) * Math.min(1, (pk + 1) / 5);   // fades in over 5 f (no pop on the landing)
        s.position.set(Math.cos(a) * r * 1.6, 0.4 + 0.02 * pk + 0.3 * (i % 3), Math.sin(a) * r); s.scale.setScalar(1.5 + 0.06 * pk); (s.material as THREE.SpriteMaterial).opacity = 0.85 * op; });
      for (let i = 0; i < NB; i++) { const a = (i * 0.618) % 1, c = (i * 0.414) % 1, y = (c * 25 + t * (0.8 + a)) % 25; bp.set([(a - 0.5) * 6 + 0.2 * Math.sin(t + i), wreckY(F) - 1 + y, (c - 0.5) * 3], i * 3); }
      bg.attributes.position.needsUpdate = true;
      for (let i = 0; i < NF; i++) { const a = t * 0.4 + i * 0.16; fp.set([6 + 2.2 * Math.cos(a) + 0.3 * Math.sin(i), 5 + 0.6 * Math.sin(a * 2 + i), 3 + 1.5 * Math.sin(a)], i * 3); }
      fg.attributes.position.needsUpdate = true;
    },
    siteLight: (group: THREE.Object3D, lamps: Lamp[]) => applySiteLight(group, { color: "#cfe2ff", ambient: "#8fa8d8", lamps }),
  };
};
