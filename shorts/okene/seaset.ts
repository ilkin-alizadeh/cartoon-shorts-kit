// The Air Pocket · SET B: the night sea in a storm (rows 4-5). The kit's Sea, the example's NIGHT light preset (copied to sea_lights.ts),
// the tug JASCON-4 riding the swell, rain, lightning, and the big exaggeration: a wave three times the tug that flips it hull-up.
// The light preset mounts its lights on the scene; they are moved into this set's group so they switch off with it.
import * as THREE from "three";
import { staticFile } from "remotion";
import { Sea } from "../../kit/sea";
import { texBase, texturesReady } from "../../kit/materials";
import { INK } from "../../kit/ink";
import { mountLights, skyUrls } from "./sea_lights";
import { buildTug, TUG } from "./tug";
import { tugFlip, tugLift, waveK, clamp, smooth } from "./places";

export const mountSea = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  texBase(staticFile("tex/"));
  const root = new THREE.Group(), before = new Set(scene.children);
  const L = mountLights(scene, gl);
  const fog = scene.fog as THREE.Fog;
  const adopt = () => { for (const c of [...scene.children]) if (!before.has(c) && c !== root && !c.userData.setRoot) root.add(c); };   // never another set's group
  adopt();
  const sea = new Sea(root);
  const tug = buildTug({ lit: 1 }); root.add(tug.g);
  // the wave wall: a curling slope, 34 m long, 7 m high, deep blue with a white foam lip (vertex colours)
  const prof: [number, number][] = []; for (let i = 0; i <= 24; i++) { const u = i / 24; prof.push([-9 + 11 * u, 7 * Math.pow(Math.sin(Math.PI * 0.5 * u), 1.6) + (u > 0.85 ? -2.2 * (u - 0.85) / 0.15 : 0)]); }
  const wg = new THREE.BufferGeometry(), pos: number[] = [], col: number[] = [], idx: number[] = [], NX = 30;
  for (let j = 0; j <= NX; j++) for (let i = 0; i < prof.length; i++) { const x = -17 + (34 * j) / NX, [z, y] = prof[i], foam = i > 18 ? 1 : 0;
    pos.push(x, y * (0.85 + 0.15 * Math.sin(j * 0.7)), z + (i > 20 ? 1.2 * (i - 20) / 4 : 0)); const c = new THREE.Color(foam ? "#e8f4ff" : i > 14 ? "#2f7fd0" : "#123f8c"); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < NX; j++) for (let i = 0; i < prof.length - 1; i++) { const a = j * prof.length + i, b = a + prof.length; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); wg.setIndex(idx); wg.computeVertexNormals();
  const wave = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.05, side: THREE.DoubleSide, emissive: new THREE.Color("#0a2a66"), emissiveIntensity: 0.5 }));
  root.add(wave);
  // rain: short streaks around the camera
  const NR = 500, rg = new THREE.BufferGeometry(), rp = new Float32Array(NR * 6), seeds = Array.from({ length: NR }, (_, i) => [((i * 0.6180339) % 1), ((i * 0.7548776) % 1), ((i * 0.5698403) % 1)]);
  rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#a9c6ff", transparent: true, opacity: 0.45 })); rain.frustumCulled = false; root.add(rain);
  // spray: white points thrown up when the wave hits
  const NP = 220, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  const spray = new THREE.Points(pg, new THREE.PointsMaterial({ color: "#eef6ff", size: 0.18, transparent: true, opacity: 0.9, depthWrite: false })); spray.frustumCulled = false; root.add(spray);
  // the lightning: a cold flash light far behind the tug
  const flash = new THREE.DirectionalLight("#cfe0ff", 0); flash.position.set(-20, 40, -30); root.add(flash);

  return { root, tug, L, fog, background: null as THREE.Color | null,
    load: async () => { await L.load(skyUrls(staticFile)); adopt(); await texturesReady(); },
    update: (F: number, cam: THREE.PerspectiveCamera) => {
      const t = 3 + F / 30;
      scene.fog = fog; scene.userData.camera = cam;
      const e = L.blend("night", "night", 0);
      L.light.fit(cam, 60, 20);
      sea.foam = [{ a: [-TUG.L / 2, 0], b: [TUG.L / 2, 0], r: TUG.B * 0.6 }];
      sea.update(t, cam, { ...e.sea, sun: e.sun, sunCol: e.sunCol });
      INK.color.set("#070b1e");
      // the tug floats, then the wave lifts it and rolls it over (bow +x, rolls about x)
      const f = sea.floatHull(0, 0, 0, TUG.L, TUG.B, t), flip = tugFlip(F);
      tug.g.position.set(0, f.y - 0.9 + tugLift(F) - (flip > 3 ? 1.2 : 0) + TUG.keelToDeck * 0.5 * Math.sin(flip), 0);
      tug.g.rotation.set(f.rx + flip, 0, f.rz, "YXZ");
      // the wave: from 30 m behind (z −) it runs in and crests over the tug at f192, then collapses into foam
      const k = waveK(F); wave.visible = k > 0;   // stays until the cut at f220 (it sinks into foam, never pops)
      wave.position.set(0, -1 + 1.2 * smooth(k * 2), -30 + 30 * smooth(k)); wave.scale.set(1, 0.3 + 0.9 * smooth(k * 1.5) - 0.7 * smooth((F - 196) / 16), 1);
      // rain (pure function of F): streaks falling around the camera
      for (let i = 0; i < NR; i++) { const [a, b, c] = seeds[i], y = 14 - ((b * 14 + F * 0.9) % 14); const x = cam.position.x + (a - 0.5) * 30, z = cam.position.z + (c - 0.5) * 30 - 8;
        rp.set([x, y, z, x + 0.05, y + 0.6, z], i * 6); }
      rg.attributes.position.needsUpdate = true;
      // spray from the crest and from the hull when it flips
      const sk = clamp((F - 186) / 30);
      for (let i = 0; i < NP; i++) { const a = (i * 0.618) % 1, b = (i * 0.414) % 1, s = sk * (0.6 + 0.4 * b);
        pp.set([(a - 0.5) * 14, sk > 0 ? 1 + 9 * Math.sin(Math.PI * s) * (0.4 + b) : -50, -2 + (b - 0.5) * 6 + 4 * s], i * 3); }
      pg.attributes.position.needsUpdate = true; spray.visible = sk > 0;
      // lightning on "2013" (f144) and on the flip (f193)
      const fl = Math.max(Math.exp(-Math.abs(F - 145) / 1.5), Math.exp(-Math.abs(F - 193) / 1.5) * 1.2);
      flash.intensity = 3.5 * (fl > 0.05 ? fl : 0);
      tug.lamps.forEach((m) => { m.visible = flip < 2; });
      return e;
    },
  };
};
