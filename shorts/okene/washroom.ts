// The Air Pocket · SET C: the upside-down crew washroom (SET_SPEC.md). Metres, room space (layout.ts).
//   const W = mountWashroom(scene, gl);  every frame:  const e = W.update(F, cam);  W.siteLight(W.chars, e)
// The old floor is the top, the old ceiling the bottom; the water fills the room up to WATER_Y and the air pocket sits above it.
// Everything that moves is a pure function of the frame.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { inkOutline, INK } from "../../kit/ink";
import { paintedWood, paintedMetal, flatPaint } from "../../kit/painted_wood";
import { applySiteLight, type Lamp } from "../../kit/character/paint";
import { Beam } from "./gear";
import { cutaway } from "./places";
import { ROOM, WATER_Y, SINK_Y, CRATE, COUNTER, VANITY, TOILET, DOOR, MATTRESS, PORTHOLE, LAMP, CLOCK, D_SCALE, CRATE_TOP, HARRISON_AT, mattressBob, type Box } from "./layout";

type T3 = [number, number, number];
const SINK_MIRROR_Y = ROOM.y1 - 0.85 - 0.45;   // the mirror stood above the sink: now below it
export const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; };

/** painted tiles: `n` × `m` tiles per repeat, each tile ±5 % tone, soft grout, a light lip on the top edge of every tile (painted relief) */
export const tiles = (o: { n: number; m: number; a: string; b?: string; grout: string; checker?: boolean; seed?: number }) => {
  const P = 512, c = canvas(P, P), g = c.getContext("2d")!, R = rnd(o.seed ?? 7), tw = P / o.n, th = P / o.m;
  g.fillStyle = o.grout; g.fillRect(0, 0, P, P);
  for (let i = 0; i < o.n; i++) for (let j = 0; j < o.m; j++) {
    const base = new THREE.Color(o.checker && (i + j) % 2 ? o.b! : o.a).multiplyScalar(0.95 + 0.1 * R());
    g.fillStyle = `#${base.getHexString()}`; g.fillRect(i * tw + 3, j * th + 3, tw - 6, th - 6);
    g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(i * tw + 5, j * th + 4, tw - 10, 3);
    g.fillStyle = "rgba(0,0,40,0.08)"; g.fillRect(i * tw + 5, (j + 1) * th - 7, tw - 10, 3);
  }
  return c;
};
/** an emissive sign: bold lettering on a plate (signs stay readable in the dark); flip = upside down (the room is) */
export const signMat = (text: string, o: { bg: string; fg: string; w?: number; h?: number; flip?: boolean; e?: number }) => {
  const W = o.w ?? 512, H = o.h ?? 160, c = canvas(W, H), g = c.getContext("2d")!;
  g.fillStyle = o.bg; g.fillRect(0, 0, W, H); g.strokeStyle = o.fg; g.lineWidth = 10; g.strokeRect(12, 12, W - 24, H - 24);
  if (o.flip) { g.translate(W, H); g.rotate(Math.PI); }
  g.fillStyle = o.fg; g.textAlign = "center"; g.textBaseline = "middle"; let fs = H * 0.5; g.font = `bold ${fs}px "DejaVu Sans", Arial, sans-serif`;
  while (g.measureText(text).width > W * 0.84) { fs -= 4; g.font = `bold ${fs}px "DejaVu Sans", Arial, sans-serif`; }
  g.fillText(text, W / 2, H / 2 + 4);
  const t = tex(c); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color("#ffffff"), emissiveIntensity: o.e ?? 0.55, roughness: 0.6 });
};
export const plate = (parent: THREE.Object3D, m: THREE.Material, w: number, h: number, p: T3, ry = 0, rz = 0) => {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), m); me.position.set(...p); me.rotation.set(0, ry, rz); parent.add(me); return me; };
const boxAt = (A: Builder, b: Box, m: THREE.Material, r = 0.02) => A.box(b.s[0], b.s[1], b.s[2], m, b.c[0], b.c[1], b.c[2], r);

// ---------- water: rings around his chest, long sparkle lines, the amber lamp's reflection; 60 % see-through ----------
const waterMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false,
  uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector2(HARRISON_AT[0], HARRISON_AT[1]) }, uLamp: { value: new THREE.Vector2(LAMP.pos[0], LAMP.pos[2]) },
    uDeep: { value: new THREE.Color("#05203f") }, uShal: { value: new THREE.Color("#0f4f78") }, uWarm: { value: new THREE.Color("#ffb257") } },
  vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `uniform float uT; uniform vec2 uC; uniform vec2 uLamp; uniform vec3 uDeep; uniform vec3 uShal; uniform vec3 uWarm; varying vec3 vW;
    void main(){
      vec2 p = vW.xz; float d = length(p - uC);
      float ring = smoothstep(0.55, 1.0, sin(d * 38.0 - uT * 5.0)) * exp(-d * 2.6) * smoothstep(0.17, 0.24, d);
      float wob = sin(p.x * 9.0 + uT * 1.3 + sin(p.y * 7.0 - uT)) * sin(p.y * 11.0 - uT * 1.1);
      // thin glints, not patches: a high-frequency pattern, only its sharpest crests
      float w2 = sin(p.x * 23.0 + uT * 1.6 + sin(p.y * 17.0 - uT)) * sin(p.y * 29.0 - uT * 1.3 + sin(p.x * 13.0));
      float lines = smoothstep(0.9, 0.985, w2) * 0.7;
      float lamp = exp(-pow(length((p - uLamp) * vec2(2.2, 0.9)), 2.0) * 2.2);
      vec3 c = mix(uDeep, uShal, 0.35 + 0.25 * wob) + vec3(0.55, 0.8, 1.0) * (0.45 * ring + 0.25 * lines) + uWarm * lamp * 0.12 * lines;
      gl_FragColor = vec4(c, 0.82 + 0.12 * ring);
      #include <colorspace_fragment>
    }` });

// ---------- caustics: rippling light on the top tiles (the old floor), additive, 4 cm off the tiles ----------
const causticMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 } },
  vertexShader: "varying vec2 vP; void main(){ vP = (modelMatrix * vec4(position,1.0)).xz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }",
  fragmentShader: `uniform float uT; varying vec2 vP;
    float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float m = 1.0; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 o = vec2(x,y); vec2 h = fract(sin(vec2(dot(i+o,vec2(127.1,311.7)), dot(i+o,vec2(269.5,183.3))))*43758.5);
      h = 0.5 + 0.4*sin(uT*0.9 + 6.2831*h); m = min(m, length(o + h - f)); } return m; }
    void main(){ float c = cell(vP * 3.2); float k = pow(1.0 - smoothstep(0.0, 0.35, abs(c - 0.42)), 3.0); gl_FragColor = vec4(vec3(0.45, 0.75, 1.0) * k * 0.22, 1.0); }` });

/** soft vertical shaft: bright at the porthole, fading upwards (additive) */
export const shaftMat = () => { const c = canvas(64, 256), g = c.getContext("2d")!, gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, "rgba(120,180,255,0.55)"); gr.addColorStop(1, "rgba(120,180,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, "rgba(0,0,0,1)"); h.addColorStop(0.5, "rgba(0,0,0,0)"); h.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  return new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); };

export const mountWashroom = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  scene.background = new THREE.Color("#0a1c30");
  scene.fog = new THREE.Fog(new THREE.Color("#0b2238"), 1.6, 6.0);
  INK.color.set("#0a1030");
  const root = new THREE.Group(), props = new THREE.Group(); root.add(props);
  const { x0, x1, y0, y1, z0, z1 } = ROOM, W = x1 - x0, H = y1 - y0, Dp = z1 - z0;

  // ---- shell: six closed sides ----
  const wallT = tex(tiles({ n: 4, m: 4, a: "#ddd6c4", grout: "#9c978c", seed: 3 })), wallM = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.35 });
  const wall = (w: number, h: number, p: T3, r: T3) => { const g = new THREE.PlaneGeometry(w, h), m = wallM.clone(); m.map = wallT.clone(); m.map.repeat.set(w / 0.6, h / 0.6); m.map.needsUpdate = true;
    const me = new THREE.Mesh(g, m); me.position.set(...p); me.rotation.set(...r); me.receiveShadow = true; root.add(me); return me; };
  wall(W, H, [0, H / 2, z0], [0, 0, 0]);                     // back
  const front = wall(W, H, [0, H / 2, z1], [0, Math.PI, 0]);   // front (behind the camera; removed for the cut-away)
  wall(Dp, H, [x0, H / 2, 0], [0, Math.PI / 2, 0]);          // left
  wall(Dp, H, [x1, H / 2, 0], [0, -Math.PI / 2, 0]);         // right
  { // top = the old floor: small checker tiles
    const t = tex(tiles({ n: 8, m: 8, a: "#a9b2ac", b: "#1c6e68", grout: "#4a544e", checker: true, seed: 11 }), [W / 0.8, Dp / 0.8]);
    const me = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 })); me.rotation.x = Math.PI / 2; me.position.y = y1; me.receiveShadow = true; root.add(me); }
  { // bottom = the old ceiling: painted steel panels with rivets
    const c = canvas(512, 512), g = c.getContext("2d")!; g.fillStyle = "#5e6f8c"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#4b5a76";
    for (let i = 0; i <= 2; i++) { g.fillRect(i * 256 - 3, 0, 6, 512); g.fillRect(0, i * 256 - 3, 512, 6); }
    g.fillStyle = "#8796b2"; for (let i = 0; i < 2; i++) for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(i * 256 + 14, k * 64 + 20, 5, 0, 7); g.fill(); g.beginPath(); g.arc(k * 64 + 20, i * 256 + 14, 5, 0, 7); g.fill(); }
    const me = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), new THREE.MeshStandardMaterial({ map: tex(c, [W / 1.2, Dp / 1.2]), roughness: 0.6 })); me.rotation.x = -Math.PI / 2; me.position.y = y0; root.add(me); }

  const A = new Builder();
  const teal = flatPaint("#2a8c8f", 0.45), cream = flatPaint("#f6efe0", 0.3), ceramic = new THREE.MeshStandardMaterial({ color: "#fbfcfd", roughness: 0.12, emissive: new THREE.Color("#2a3346"), emissiveIntensity: 0.6 });
  const chrome = paintedMetal("#c9d3df", { rough: 0.22, metal: 0.6 }), steel = paintedMetal("#5f7896", { rough: 0.45 }), rubber = flatPaint("#1b1f2a", 0.8);
  const brass = paintedMetal("#d9a441", { rough: 0.3, metal: 0.5 }), red = flatPaint("#d23a2c", 0.5), pipe = paintedMetal("#9aa7b8", { rough: 0.4 });

  // ---- tile trim: the teal band at the old waist height (4.5 cm proud, never flush: no flicker) ----
  const bandY = y1 - 1.08;
  A.box(W - 0.02, 0.14, 0.045, teal, 0, bandY, z0 + 0.0225, 0.01);
  A.box(0.045, 0.14, Dp - 0.02, teal, x0 + 0.0225, bandY, 0, 0.01);
  A.box(0.045, 0.14, Dp - 0.02, teal, x1 - 0.0225, bandY, 0, 0.01);

  // ---- the upturned vanity and sink (right wall): cabinet up to the top, the counter's old top facing down, the basin opening down ----
  const vanity = new THREE.MeshStandardMaterial({ color: "#eef1f4", roughness: 0.35 }), knob = paintedMetal("#d9a441", { rough: 0.3, metal: 0.5 });
  boxAt(A, VANITY, vanity, 0.02); boxAt(A, COUNTER, ceramic, 0.012);
  // two cabinet doors with a frame and brass knobs (upside down: the knobs now sit near the counter)
  for (const z of [VANITY.c[2] - 0.17, VANITY.c[2] + 0.17]) { A.box(0.02, VANITY.s[1] - 0.12, 0.3, new THREE.MeshStandardMaterial({ color: "#e2e7ee", roughness: 0.35 }), VANITY.c[0] - VANITY.s[0] / 2 - 0.01, VANITY.c[1], z, 0.008);
    A.ball(0.018, knob, VANITY.c[0] - VANITY.s[0] / 2 - 0.035, SINK_Y + 0.17, z + (z < VANITY.c[2] ? 0.11 : -0.11)); }
  A.at([COUNTER.c[0], COUNTER.c[1] - 0.026, COUNTER.c[2]], [Math.PI, 0, 0], 1, () => { A.put(new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), ceramic, [0, -0.005, 0], [0, 0, 0], [1, 0.45, 1.25]); });
  // the tap: it stood on the counter, now hangs below its back edge
  A.cyl(0.022, 0.16, chrome, 0.98, COUNTER.c[1] - 0.105, COUNTER.c[2] - 0.22); A.cyl(0.018, 0.14, chrome, 0.92, COUNTER.c[1] - 0.18, COUNTER.c[2] - 0.22, [0, 0, Math.PI / 2]);
  A.cyl(0.03, 0.03, red, 1.2, COUNTER.c[1] - 0.04, COUNTER.c[2] - 0.17);
  // the mirror stood above the sink: now below it, half in the water
  A.box(0.03, 0.62, 0.52, chrome, x1 - 0.03, SINK_MIRROR_Y, COUNTER.c[2], 0.01);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.56), new THREE.MeshStandardMaterial({ color: "#a9c4e6", roughness: 0.05, metalness: 0.9 }));
  mirror.position.set(x1 - 0.05, SINK_MIRROR_Y, COUNTER.c[2]); mirror.rotation.y = -Math.PI / 2; root.add(mirror);

  // ---- the toilet hangs from the top (back-left): bowl, open seat, lid hanging, tank on the back wall ----
  A.at([TOILET.c[0], y1, TOILET.c[2]], [Math.PI, 0, 0], 1, () => {
    A.cyl(0.13, 0.16, ceramic, 0, 0.08, 0.05, [0, 0, 0], 18, 0.17);                  // pedestal
    A.put(new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), ceramic, [0, 0.3, 0.08], [Math.PI, 0, 0], [1, 0.75, 1.3]);   // bowl
    A.put(new THREE.TorusGeometry(0.17, 0.028, 10, 24), cream, [0, 0.31, 0.08], [Math.PI / 2, 0, 0], [1, 1.3, 1]);                       // seat
    A.box(0.38, 0.03, 0.46, cream, 0, 0.52, -0.16, 0.01, [1.25, 0, 0]);               // lid hangs open (towards the bottom)
    A.box(0.42, 0.34, 0.18, ceramic, 0, 0.55, -0.24, 0.03);                            // tank
  });
  A.cyl(0.035, 0.6, pipe, TOILET.c[0] + 0.12, y1 - 0.3, z0 + 0.06);

  // ---- pipes along the top-back corner, with a red valve wheel ----
  A.cyl(0.045, W - 0.1, pipe, 0, y1 - 0.12, z0 + 0.09, [0, 0, Math.PI / 2]); A.cyl(0.03, W - 0.1, pipe, 0, y1 - 0.24, z0 + 0.08, [0, 0, Math.PI / 2]);
  for (const x of [-1.0, -0.2, 0.6]) A.box(0.04, 0.2, 0.1, steel, x, y1 - 0.15, z0 + 0.05, 0.005);
  A.put(new THREE.TorusGeometry(0.08, 0.012, 8, 20), red, [0.25, y1 - 0.12, z0 + 0.17]); A.cyl(0.015, 0.1, steel, 0.25, y1 - 0.12, z0 + 0.13, [Math.PI / 2, 0, 0]);

  // ---- the steel door (left wall), upside down: slab, frame, rubber seal, wheel lock, porthole ----
  const dz = (DOOR.z0 + DOOR.z1) / 2, dw = DOOR.z1 - DOOR.z0, dh = DOOR.y1 - DOOR.y0, dy = (DOOR.y0 + DOOR.y1) / 2;
  A.box(0.05, dh + 0.08, dw + 0.12, rubber, x0 + 0.02, dy - 0.04, dz, 0.01);
  A.box(0.07, dh, dw, steel, x0 + 0.06, dy, dz, 0.03);
  for (const k of [-1, 1]) A.box(0.03, 0.05, dw - 0.1, paintedMetal("#4c6383"), x0 + 0.105, dy + k * 0.6, dz, 0.01);
  A.put(new THREE.TorusGeometry(0.16, 0.018, 10, 28), red, [x0 + 0.16, 1.62, dz], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 3; i++) A.cyl(0.01, 0.32, red, x0 + 0.16, 1.62, dz, [i * Math.PI / 3, 0, 0]);
  A.cyl(0.03, 0.08, steel, x0 + 0.12, 1.62, dz, [0, 0, Math.PI / 2]);
  A.put(new THREE.TorusGeometry(0.13, 0.025, 10, 28), brass, [x0 + 0.1, DOOR.y0 + 0.5, dz], [0, Math.PI / 2, 0]);   // the door porthole (was high, now low: under water)
  const dGlass = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshStandardMaterial({ color: "#0d2a5e", emissive: new THREE.Color("#0a2a6a"), emissiveIntensity: 0.6, roughness: 0.1 }));
  dGlass.position.set(x0 + 0.1, DOOR.y0 + 0.5, dz); dGlass.rotation.y = Math.PI / 2; root.add(dGlass);

  // ---- the crate he stands on (under water) ----
  const crate = new THREE.Mesh(new THREE.BoxGeometry(...CRATE.s), paintedWood({ base: "#5e4430", width: 0.11, len: 0, metres: 0.9, grain: 0.8, seed: 5 })); crate.position.set(...CRATE.c); crate.castShadow = crate.receiveShadow = true; props.add(crate);
  for (const k of [-1, 1]) A.box(CRATE.s[0] + 0.02, 0.05, CRATE.s[2] + 0.02, paintedMetal("#3c4458"), CRATE.c[0], CRATE.c[1] + k * 0.15, CRATE.c[2], 0.005);

  // ---- porthole under water (back wall): brass ring with bolts, deep blue glow = the cool source ----
  A.put(new THREE.TorusGeometry(PORTHOLE.r, 0.045, 12, 32), brass, [PORTHOLE.x, PORTHOLE.y, z0 + 0.03]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; A.ball(0.018, brass, PORTHOLE.x + Math.cos(a) * (PORTHOLE.r + 0.07), PORTHOLE.y + Math.sin(a) * (PORTHOLE.r + 0.07), z0 + 0.03); }
  const glass = new THREE.Mesh(new THREE.CircleGeometry(PORTHOLE.r, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color("#3f8cff").multiplyScalar(1.6), toneMapped: false, fog: false }));
  glass.position.set(PORTHOLE.x, PORTHOLE.y, z0 + 0.012); root.add(glass);

  // ---- the battery lantern hanging on a cable from the top (old floor), in front of him = the warm source ----
  const [lx, ly, lz] = LAMP.pos;
  A.cyl(0.004, y1 - ly - 0.1, rubber, lx, (y1 + ly + 0.1) / 2, lz);                                 // cable
  A.cyl(0.05, 0.03, steel, lx, ly + 0.09, lz, [0, 0, 0], 16, 0.035); A.cyl(0.06, 0.02, steel, lx, ly - 0.085, lz);   // cap and base
  for (let i = 0; i < 5; i++) A.cyl(0.005, 0.16, steel, lx + Math.cos(i * 1.2566) * 0.05, ly, lz + Math.sin(i * 1.2566) * 0.05);   // cage
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb040").multiplyScalar(3.0), toneMapped: false, fog: false }));
  bulb.position.set(lx, ly, lz); root.add(bulb);
  plate(root, signMat("EXIT", { bg: "#0f7a3c", fg: "#eaffef", flip: true, e: 0.9 }), 0.3, 0.1, [0.05, 2.0, z0 + 0.012]);
  plate(root, signMat("NO SMOKING", { bg: "#f4f0e6", fg: "#c62a22", flip: true, e: 0.6 }), 0.5, 0.16, [-0.95, 1.55, z0 + 0.012]);
  plate(root, signMat("CREW WC", { bg: "#1f3b6e", fg: "#f2e9d0", flip: true, e: 0.5 }), 0.3, 0.1, [x0 + 0.106, 2.1, dz], Math.PI / 2);   // on the door, facing into the room
  { const m = signMat("GALLEY STORES", { bg: "#ffd25a", fg: "#2b2216", e: 1.2 }); plate(root, m, 0.5, 0.11, [CRATE.c[0], CRATE.c[1] + 0.02, CRATE.c[2] + CRATE.s[2] / 2 + 0.01]); }

  // ---- life ring with the ship's name (left wall, in the air) ----
  { const ring = new THREE.Group(); const segs = 8;
    for (let i = 0; i < segs; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 8, (Math.PI * 2) / segs), i % 2 ? flatPaint("#f5f1e8", 0.5) : flatPaint("#f05a1f", 0.5)); t.rotation.z = (i * Math.PI * 2) / segs; t.castShadow = true; ring.add(t); }
    ring.position.set(-1.0, 1.82, z0 + 0.07); props.add(ring);
    plate(root, signMat("JASCON-4", { bg: "#f05a1f", fg: "#ffffff", flip: true, e: 0.8 }), 0.36, 0.1, [-1.0, 1.5, z0 + 0.012]); }

  // ---- the wall clock (back wall, upside down) ----
  const clock = new THREE.Group(); clock.position.set(CLOCK.x, CLOCK.y, z0 + 0.03); clock.rotation.z = Math.PI; root.add(clock);
  { const face = canvas(256, 256), g = face.getContext("2d")!; g.fillStyle = "#fbf8f0"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = "#1b1b24";
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.save(); g.translate(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.rotate(a); g.fillRect(-4, -12, 8, 24); g.restore(); }
    g.font = "bold 44px \"DejaVu Sans\", sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; [["12", 0], ["3", 1], ["6", 2], ["9", 3]].forEach(([n, k]) => { const a = (Number(k) / 4) * Math.PI * 2; g.fillText(String(n), 128 + Math.sin(a) * 70, 128 - Math.cos(a) * 70); });
    const fm = new THREE.Mesh(new THREE.CircleGeometry(CLOCK.r, 32), new THREE.MeshStandardMaterial({ map: tex(face), roughness: 0.4, emissive: new THREE.Color("#ffffff"), emissiveMap: tex(face), emissiveIntensity: 0.12 })); clock.add(fm);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(CLOCK.r, 0.018, 10, 32), flatPaint("#20283c", 0.4)); clock.add(rim); }
  const hand = (len: number, w: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.006), flatPaint("#151520", 0.5)); m.geometry.translate(0, len / 2 - 0.015, 0); m.position.z = 0.012; clock.add(m); return m; };
  const hourH = hand(0.09, 0.016), minH = hand(0.135, 0.01);

  // ---- floating junk + the mattress (they bob on the ripples) ----
  const mat = (() => { const c = canvas(256, 256), g = c.getContext("2d")!; g.fillStyle = "#e9edf4"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#3c63b8"; for (let i = 0; i < 256; i += 32) g.fillRect(i, 0, 12, 256);
    return new THREE.MeshStandardMaterial({ map: tex(c, [2, 1]), roughness: 0.85 }); })();
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(...MATTRESS.s), mat); mattress.castShadow = mattress.receiveShadow = true; props.add(mattress);
  const floats: { o: THREE.Object3D; x: number; z: number; ph: number; spin: number; h: number }[] = [];
  const addFloat = (o: THREE.Object3D, x: number, z: number, h: number, ph: number, spin: number) => { o.traverse((q) => { (q as THREE.Mesh).castShadow = true; }); props.add(o); floats.push({ o, x, z, ph, spin, h }); };
  { const s = new THREE.Group(), sole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.02, 16), flatPaint("#e8452c", 0.6)); sole.scale.set(1, 1, 2.6); s.add(sole);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI), flatPaint("#2b3f8c", 0.5)); strap.position.set(0, 0.01, 0.03); s.add(strap); addFloat(s, 0.72, 0.4, 0.004, 0.3, 0.6); }
  { const b = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 14), new THREE.MeshStandardMaterial({ color: "#58c08a", roughness: 0.2 })); body.rotation.z = Math.PI / 2; b.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.03, 10), flatPaint("#e33b30")); cap.rotation.z = Math.PI / 2; cap.position.x = 0.12; b.add(cap); addFloat(b, -0.35, 0.55, 0.0, 1.7, -0.4); }
  { const s = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.05), flatPaint("#f2a1c0", 0.3)); addFloat(s, 0.55, -0.05, 0.006, 2.4, 0.9); }
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 16), flatPaint("#fbfbf6", 0.9)); r.rotation.x = Math.PI / 2; addFloat(r, -0.95, 0.4, 0.01, 4.1, 0.2); }
  { const l = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8), chrome); h.rotation.z = Math.PI / 2; l.add(h);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), chrome); cup.rotation.x = Math.PI; cup.position.x = 0.15; l.add(cup); addFloat(l, 0.15, 0.6, 0.0, 5.2, 0.5); }

  // ---- the little yellow fish (under water, near him) ----
  const fish = new THREE.Group(); { const y = flatPaint("#ffd21f", 0.4);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshStandardMaterial({ color: "#ffd21f", emissive: new THREE.Color("#ffb400"), emissiveIntensity: 0.8 })); b.scale.set(1.6, 1, 0.7); fish.add(b);
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 3), y); t.rotation.z = Math.PI / 2; t.position.x = -0.07; fish.add(t);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), flatPaint("#111")); e.position.set(0.035, 0.01, 0.022); fish.add(e); } props.add(fish);

  root.add(A.done());
  props.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; });
  inkOutline(props, { width: 0.008, min: 0.8, max: 2.2 });

  // ---- water, light shafts with motes, caustics ----
  const water = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp, 1, 1), waterMat()); water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y; water.renderOrder = 5; root.add(water);
  const caus = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.05, Dp - 0.05), causticMat()); caus.rotation.x = Math.PI / 2; caus.position.y = y1 - 0.04; caus.renderOrder = 4; root.add(caus);
  const shafts = new THREE.Group(), sm = shaftMat();
  for (const [a, w] of [[0.15, 0.5], [-0.35, 0.36], [0.6, 0.3]] as [number, number][]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, WATER_Y - PORTHOLE.y + 0.25), sm);
    p.geometry.translate(0, (WATER_Y - PORTHOLE.y + 0.25) / 2, 0); p.position.set(PORTHOLE.x, PORTHOLE.y - 0.2, z0 + 0.25); p.rotation.set(-0.35, a, 0.25 * a); shafts.add(p); }
  shafts.renderOrder = 3; root.add(shafts);
  const NM = 70, mg = new THREE.BufferGeometry(), mp = new Float32Array(NM * 3), Rm = rnd(21), seeds = Array.from({ length: NM }, () => [Rm(), Rm(), Rm()]);
  mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: "#9cc8ff", size: 0.012, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); motes.renderOrder = 4; root.add(motes);

  // ---- row 10, the CROSS-SECTION (front wall cut away, seen from outside): steel cut edge, the water's cut face, pressure arrows ----
  const section = new THREE.Group(); root.add(section); { const S = new Builder(), cut = paintedMetal("#3a4458"), t = 0.09;
    S.box(W + 2 * t, t, 0.06, cut, 0, y1 + t / 2, z1); S.box(W + 2 * t, t, 0.06, cut, 0, y0 - t / 2, z1);
    S.box(t, H, 0.06, cut, x0 - t / 2, H / 2, z1); S.box(t, H, 0.06, cut, x1 + t / 2, H / 2, z1); section.add(S.done(false));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W, WATER_Y - y0), new THREE.MeshBasicMaterial({ color: "#1b6fa8", transparent: true, opacity: 0.42, depthWrite: false, fog: false }));
    face.position.set(0, (WATER_Y + y0) / 2, z1 - 0.005); face.renderOrder = 6; section.add(face);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.018), new THREE.MeshBasicMaterial({ color: new THREE.Color("#bfe8ff").multiplyScalar(1.4), toneMapped: false, fog: false }));
    line.position.set(0, WATER_Y, z1 - 0.004); line.renderOrder = 7; section.add(line);
    // painted arrows, no text: the trapped air (pale) presses DOWN on the water, the sea (blue) pushes UP; they meet at the waterline
    const arrow = (x: number, y: number, down: boolean, col: string) => { const a = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.3), toneMapped: false, fog: false });
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.22), m); shaft.position.y = 0.11; a.add(shaft);
      const head = new THREE.Mesh(new THREE.CircleGeometry(0.075, 3), m); head.rotation.z = Math.PI / 2; head.position.y = 0.0; a.add(head);   // triangle pointing −y
      a.rotation.z = down ? 0 : Math.PI; a.position.set(x, y, z1 + 0.02); a.renderOrder = 9; a.userData = { y, down }; section.add(a); return a; };
    for (const x of [-0.9, -0.3, 0.3, 0.9]) { arrow(x, WATER_Y + 0.08, true, "#f4f1ea"); arrow(x + 0.15, WATER_Y - 0.08, false, "#57b2ff"); } }
  /** the battery lantern's strength over the story: full; flickers out on "pitch-black" (f391); limps back weaker; fades as the days pass; nearly dead when the divers come */
  const lampK = (F: number) => {
    if (F < 384) return 1;
    if (F < 430) { const k = F < 391 ? (Math.sin(F * 2.7) > 0 ? 1 : 0.25) : F < 412 ? 0.04 : Math.min(1, (F - 412) / 18) * 0.72 * (Math.sin(F * 3.1) > -0.4 ? 1 : 0.4); return Math.max(0.04, k); }
    if (F < 706) return 0.72;
    if (F < 893) return 0.72 - 0.3 * Math.min(1, (F - 706) / 120);
    return 0.1;
  };
  const beam = new Beam(root, 3.2, true);

  // ---- lights: amber battery lamp (key, crisp shadow) + blue porthole glow + low blue fill ----
  const amber = new THREE.PointLight("#ffb05a", 0.36, 0, 2.6); amber.position.set(lx, ly - 0.06, lz); amber.castShadow = true; amber.shadow.mapSize.set(1024, 1024); amber.shadow.radius = 2; amber.shadow.bias = -0.002; root.add(amber);
  const blue = new THREE.PointLight("#3f8fd8", 1.5, 0, 2); blue.position.set(PORTHOLE.x, PORTHOLE.y, z0 + 0.25); root.add(blue);
  const blueUp = new THREE.PointLight("#5a9cd0", 0.2, 0, 2); blueUp.position.set(-0.6, WATER_Y + 0.3, 0.4); root.add(blueUp);   // light scattered up out of the water onto the pocket (above the water, away from the crate)
  const fill = new THREE.HemisphereLight("#4a7ea8", "#0c1a2c", 0.34); root.add(fill);
  scene.add(root);

  // the characters' group: stands on the crate top, 1 unit = 1 D
  const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); chars.position.set(0, CRATE_TOP, 0); root.add(chars);

  const bulbCol = (bulb.material as THREE.MeshBasicMaterial).color.clone(), fog = scene.fog as THREE.Fog, fogCol = fog.color.clone();
  return { root, chars, water, beam, lampK, lamp: new THREE.Vector3(...LAMP.pos), porthole: new THREE.Vector3(PORTHOLE.x, PORTHOLE.y, z0 + 0.25),
    fog, background: new THREE.Color("#0a1c30"),
    /** everything alive at frame F (pure function of F) */
    update: (F: number, cam: THREE.Camera) => {
      const t = F / 30, lk = lampK(F), cutK = cutaway(F), under = cam.position.y < WATER_Y - 0.02;
      // modes: the cut-away (row 10) and under water (row 9)
      front.visible = !cutK; section.visible = cutK;
      section.children.forEach((a) => { if (a.userData.down !== undefined) a.position.y = a.userData.y + (a.userData.down ? 1 : -1) * 0.025 * Math.sin(t * 4); });
      if (cutK) { fog.near = 4; fog.far = 12; fog.color.set("#06142a"); }
      else if (under) { fog.near = 0.1; fog.far = 2.6; fog.color.set("#0b3d66"); }
      else { fog.near = 1.6; fog.far = 6.0; fog.color.copy(fogCol); }
      (bulb.material as THREE.MeshBasicMaterial).color.copy(bulbCol).multiplyScalar(lk); amber.intensity = 0.36 * lk;
      const black = F >= 391 && F < 412 ? 0.5 : 1;   // "pitch-black": the lantern dies and the room sinks to the porthole's glow
      blue.intensity = 1.5 * (F >= 893 ? 0.55 : 1) * black; fill.intensity = 0.34 * black; blueUp.intensity = 0.2 * black;
      (water.material as THREE.ShaderMaterial).uniforms.uT.value = t; (caus.material as THREE.ShaderMaterial).uniforms.uT.value = t;
      mattress.position.set(MATTRESS.c[0], MATTRESS.c[1] + mattressBob(F), MATTRESS.c[2]); mattress.rotation.set(0.012 * Math.sin(t * 1.9), 0.04, 0.015 * Math.sin(t * 2.2 + 1));
      for (const f of floats) { f.o.position.set(f.x + 0.02 * Math.sin(t * 0.4 + f.ph), WATER_Y + f.h + 0.006 * Math.sin(t * 2.1 + f.ph), f.z + 0.02 * Math.cos(t * 0.35 + f.ph)); f.o.rotation.set(0.15 * Math.sin(t * 1.7 + f.ph), f.spin * t * 0.3 + f.ph, 0.12 * Math.sin(t * 1.3 + f.ph)); }
      const fa = t * 0.9; fish.position.set(0.0 + 0.28 * Math.cos(fa), 1.28 + 0.03 * Math.sin(t * 2.3), 0.05 + 0.18 * Math.sin(fa)); fish.rotation.set(0, -fa - Math.PI / 2 + 0.15 * Math.sin(t * 14), 0);
      if (F >= 712 && F < 760) { const k = (F - 712) / 48; fish.position.set(0.75 - 1.1 * k, WATER_Y + 0.012 + 0.01 * Math.sin(F * 0.9), -0.12 + 0.05 * Math.sin(F * 0.3)); fish.rotation.set(0, Math.PI + 0.2 * Math.sin(F * 1.3), 0.1); }
      for (let i = 0; i < NM; i++) { const [a, b, c] = seeds[i], up = (b + t * 0.05 * (0.5 + a)) % 1; mp[i * 3] = PORTHOLE.x + (a - 0.5) * 0.9 + 0.05 * Math.sin(t + c * 9); mp[i * 3 + 1] = PORTHOLE.y - 0.1 + up * (WATER_Y - PORTHOLE.y + 0.05); mp[i * 3 + 2] = z0 + 0.15 + c * 0.9; }
      mg.attributes.position.needsUpdate = true;
      // a normal clock; row 13 (f752-800) spins it through the three days (~62 h), easing in and out
      const mins = (F / 30) * 0.5 + 23 * 60 + 47 + 62 * 60 * (F < 752 ? 0 : F > 800 ? 1 : (1 - Math.cos(Math.PI * (F - 752) / 48)) / 2) + (F >= 600 ? 9 * 60 : 0);
      minH.rotation.z = -((mins % 60) / 60) * Math.PI * 2; hourH.rotation.z = -(((mins / 60) % 12) / 12) * Math.PI * 2;
      void cam;
      return { night: 1 };
    },
    /** the site light on the characters (group in D): amber lit side, blue shaded side, the two practical lamps */
    siteLight: (group: THREE.Object3D, F = 560, torch?: THREE.Vector3) => {
      const at = (v: THREE.Vector3) => { const p = group.worldToLocal(v.clone()); return [p.x, p.y, p.z] as [number, number, number]; };
      const lk = lampK(F), lamps: Lamp[] = [torch ? { pos: at(torch), color: "#fff0b0", strength: 0.75, reach: 2.5 / D_SCALE } : { pos: at(new THREE.Vector3(...LAMP.pos)), color: "#ffb05a", strength: 0.6 * Math.max(0.15, lk), reach: 3.0 / D_SCALE },
        { pos: at(new THREE.Vector3(PORTHOLE.x, PORTHOLE.y, z0 + 0.25)), color: "#4a90d8", strength: 0.35, reach: 2.0 / D_SCALE }];
      applySiteLight(group, { color: "#f0dcc2", ambient: "#bcc8e4", lamps });
    },
  };
};
