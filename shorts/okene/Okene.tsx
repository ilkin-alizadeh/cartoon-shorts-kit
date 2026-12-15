// The Air Pocket · the whole short: five sets mounted once, the active one shown per shot (places.ts SHOTS), the cast rebuilt every frame.
//   npx remotion studio shorts/okene/index.ts
//   npx remotion still shorts/okene/index.ts Okene out/okene_still.png --frame=560 --scale=0.5
// Order inside every frame: camera → the living set → the characters (face light recomputed from the head's real turn, rule 3) → gear and torch beams.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { solvePose, type V3 } from "../../kit/character/skeleton";
import type { Lamp } from "../../kit/character/paint";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { mountWashroom } from "./washroom";
import { mountCorridor, CORR_LAMPS, BEHIND_LAMP } from "./corridor";
import { mountSea } from "./seaset";
import { mountSeabed } from "./seabed";
import { mountBell, BELL_LAMP } from "./bell";
import { actorsAt, faceLight, POSES, toD } from "./acting";
import { HARRISON } from "./cast";
import { brownSkin, diverGear, Beam } from "./gear";
import { camAt, shotAt, dip, type SetId } from "./places";
import { washCam, WIDTH, HEIGHT, LAMP, D_SCALE, WATER_Y } from "./layout";
import { WORDS, type Word } from "./words";

export type OkeneProps = { skeleton?: boolean; /** false = no captions (for checkers/flaw_scan.py) */ captions?: boolean };

const SEABED_SUN = new THREE.Vector3(-6, 40, 8);

const Inner: React.FC<{ skeleton: boolean; washroomOnly: boolean }> = ({ skeleton, washroomOnly }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const sets = useMemo(() => {
    const W = mountWashroom(scene, gl), C = mountCorridor(), S = mountSea(scene, gl), B = mountSeabed(), L = mountBell();
    for (const r of [W.root, C.root, S.root, B.root, L.root]) r.userData.setRoot = true;
    scene.add(C.root, S.root, B.root, L.root);
    const seaBeams = [new Beam(B.root, 9), new Beam(B.root, 9)];
    return { W, C, S, B, L, seaBeams };
  }, [scene, gl]);
  const { W, C, S, B, L, seaBeams } = sets;
  // hold the render until the sea's skies (HDRI) and the textures are loaded
  const [handle] = useState(() => delayRender("skies and textures"));
  useEffect(() => { (async () => { try { await S.load(); } catch (e) { console.error(e); }
    for (const r of [W.root, C.root, S.root, B.root, L.root]) if (r.parent !== scene) scene.add(r);   // every set stays a direct child of the scene
    continueRender(handle); })(); }, [S, handle, W, C, B, L, scene]);

  const set: SetId = washroomOnly ? "washroom" : shotAt(F).set;
  const s = washroomOnly ? washCam(F) : camAt(F), fwd = new THREE.Vector3(...s.target).sub(new THREE.Vector3(...s.pos)).normalize();
  cam.position.set(...s.pos); cam.up.copy(new THREE.Vector3(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll))); cam.lookAt(...s.target);
  cam.fov = s.fov; cam.near = set === "sea" || set === "seabed" ? 0.1 : 0.03; cam.far = set === "sea" ? 400 : set === "seabed" ? 80 : 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld();

  // the active set only (hidden groups hold their lights too: those lights do not render)
  W.root.visible = set === "washroom"; C.root.visible = set === "corridor"; S.root.visible = set === "sea"; B.root.visible = set === "seabed"; L.root.visible = set === "bell";
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  if (set === "sea") { S.update(F, cam); }
  else {
    scene.environment = null;
    if (set === "washroom") { W.update(F, cam); scene.fog = W.fog; scene.background = W.background; }
    if (set === "corridor") { C.update(F); scene.fog = C.fog; scene.background = C.background; }
    if (set === "seabed") { B.update(F); scene.fog = B.fog; scene.background = B.background; }
    if (set === "bell") { L.update(F); scene.fog = L.fog; scene.background = L.background; }
  }
  if (set !== "washroom") W.beam.off();
  if (set !== "seabed") seaBeams.forEach((b) => b.off());

  const chars = set === "washroom" ? W.chars : set === "corridor" ? C.chars : set === "seabed" ? B.chars : set === "bell" ? L.chars : null;
  useLayoutEffect(() => {
    if (!chars) { invalidate(); return; }
    chars.updateMatrixWorld(true);
    const camL = chars.worldToLocal(cam.position.clone()), cD: V3 = [camL.x, camL.y, camL.z];
    const toLocal = (v: THREE.Vector3): V3 => { const p = chars.worldToLocal(v.clone()); return [p.x, p.y, p.z]; };
    const actors = washroomOnly ? [{ id: "harrison", pose: POSES[0].pose, cast: HARRISON, brown: true, diver: false }] : actorsAt(F, set);
    const torchesW: { from: THREE.Vector3; dir: THREE.Vector3 }[] = [];
    const built = actors.map((a) => {
      const pose = a.pose(F), toCam = new THREE.Vector3(cD[0] - pose.hips[0], cD[1] - pose.hips[1] - 1.5, cD[2] - pose.hips[2]).normalize(), jt = solvePose(pose, toCam);
      const head: V3 = [jt.head.x, jt.head.y, jt.head.z];
      // the key light that shades the face, per set (rule 3: turned by the head's offset from the camera)
      let key: V3;
      if (set === "washroom") key = F >= 930 && W.beam.spot.intensity > 0 ? toLocal(W.beam.spot.position) : toD(LAMP.pos);
      else if (set === "corridor") key = toLocal(C.toWorld(a.id.startsWith("harrison") ? BEHIND_LAMP : CORR_LAMPS[1]));
      else if (set === "seabed") key = toLocal(SEABED_SUN);
      else key = toLocal(new THREE.Vector3(...BELL_LAMP));
      const light = faceLight(pose.head?.turn ?? pose.turn, head, cD, key);
      const env: Env = { cam: cD, light, shadow: "#0a1026", shadowStrength: a.diver || set === "seabed" ? 0 : 0.5, shadowLength: 1.0 };
      const g = buildCharacter(pose, a.cast.style, env);
      if (a.brown) brownSkin(g, light);
      if (a.diver) {
        const aim = new THREE.Vector3(...toLocal(set === "washroom" ? new THREE.Vector3(0.22, 1.85, -0.36) : new THREE.Vector3(0, 3.2, 0.5)));
        const t = diverGear(g, jt, toCam, aim);
        const from = chars.localToWorld(t.lens.clone()), to = chars.localToWorld(t.lens.clone().add(t.dir));
        torchesW.push({ from, dir: to.sub(from).normalize() });
      }
      if (skeleton) addSkeletonOverlay(g);
      chars.add(g); g.updateMatrixWorld(true);
      return { g, a };
    });
    // the torches: washroom (the light switches on as he swims in), seabed (two)
    if (set === "washroom") { const t = torchesW[0]; if (t) W.beam.set(t.from, t.dir, 6 * Math.min(1, (F - 893) / 6), 1); else W.beam.off(); }
    if (set === "seabed") seaBeams.forEach((b, i) => { const t = torchesW[i]; if (t) b.set(t.from, t.dir, 30, 1.4); else b.off(); });
    // site light on the characters (the same lamps that light the set)
    if (set === "washroom") W.siteLight(chars, F, W.beam.spot.intensity > 0 ? W.beam.spot.position : undefined);
    if (set === "corridor") built.forEach(({ g, a }) => C.siteLight(g, a.id.startsWith("harrison")));
    if (set === "seabed") { const lamps: Lamp[] = torchesW.slice(0, 2).map((t) => ({ pos: toLocal(t.from), color: "#fff0b0", strength: 0.6, reach: 4 / D_SCALE })); B.siteLight(chars, lamps); }
    if (set === "bell") L.siteLight(chars);
    invalidate();
    return () => built.forEach(({ g }) => { chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

/** caption chunks: at most 4 words, broken after punctuation */
const CHUNKS: Word[][] = (() => { const out: Word[][] = []; let cur: Word[] = [];
  for (const w of WORDS) { cur.push(w); if (cur.length >= 4 || /[.,!?]$/.test(w.t)) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur); return out; })();
const Captions: React.FC = () => {
  const F = useCurrentFrame(), i = CHUNKS.findIndex((l, k) => F >= l[0].f0 - 2 && F < (CHUNKS[k + 1]?.[0].f0 ?? l[l.length - 1].f1 + 20) - 2);
  if (i < 0) return null; const line = CHUNKS[i];
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 520, pointerEvents: "none" }}>
      <div style={{ maxWidth: 900, textAlign: "center", fontFamily: "'Arial Black', 'DejaVu Sans', Arial, sans-serif", fontSize: 76, lineHeight: 1.15, fontWeight: 900, textTransform: "uppercase" }}>
        {line.map((w, k) => { const on = F >= w.f0 && F < w.f1 + 2;
          return <span key={k} style={{ color: on ? "#ffd23a" : "#ffffff", WebkitTextStroke: "10px #10121e", paintOrder: "stroke", marginRight: 22, display: "inline-block", transform: `scale(${on ? 1.08 : 1})` }}>{w.t}</span>; })}
      </div>
    </AbsoluteFill>
  );
};

/** the time-jump dip (row 11) and the under-water tint (row 9) */
const Overlays: React.FC<{ washroomOnly: boolean }> = ({ washroomOnly }) => {
  const F = useCurrentFrame(); if (washroomOnly) return null;
  const s = camAt(F), under = shotAt(F).set === "washroom" && s.pos[1] < WATER_Y - 0.02;
  return (<>
    {under && <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(40,120,190,0.10) 0%, rgba(10,50,100,0.32) 100%)", pointerEvents: "none" }} />}
    {dip(F) > 0 && <AbsoluteFill style={{ backgroundColor: `rgba(6,10,24,${dip(F).toFixed(3)})`, pointerEvents: "none" }} />}
  </>);
};

const Frame: React.FC<OkeneProps & { washroomOnly: boolean }> = ({ skeleton, captions = true, washroomOnly }) => (
  <AbsoluteFill style={{ backgroundColor: "#081634" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 87.7, near: 0.03, far: 40 }}>
      <Inner skeleton={skeleton ?? skeletonDebugDefault()} washroomOnly={washroomOnly} />
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(4,8,30,0.3) 100%)", pointerEvents: "none" }} />
    <Overlays washroomOnly={washroomOnly} />
    {captions && <Captions />}
  </AbsoluteFill>
);
export const Okene: React.FC<OkeneProps> = (p) => <Frame {...p} washroomOnly={false} />;
export const OkeneWashroom: React.FC<OkeneProps> = (p) => <Frame {...p} washroomOnly />;
