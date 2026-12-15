// The Air Pocket · SET C, the upside-down washroom, with Harrison and word-by-word captions.
//   npx remotion studio shorts/okene/index.ts
//   npx remotion still shorts/okene/index.ts OkeneWashroom out/okene_still.png --frame=560 --scale=0.5
// Order inside every frame: camera → the living set → the characters (face light recomputed from the head's real turn, rule 3).
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { solvePose, type V3 } from "../../kit/character/skeleton";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { mountWashroom } from "./washroom";
import { POSES, faceLight, toD } from "./acting";
import { washCam, WIDTH, HEIGHT, LAMP } from "./layout";
import { WORDS, type Word } from "./words";

export type OkeneProps = { skeleton?: boolean; /** false = no captions (for checkers/flaw_scan.py) */ captions?: boolean };

const Inner: React.FC<{ skeleton: boolean }> = ({ skeleton }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => mountWashroom(scene, gl), [scene, gl]);

  const s = washCam(F), fwd = new THREE.Vector3(...s.target).sub(new THREE.Vector3(...s.pos)).normalize();
  cam.position.set(...s.pos); cam.up.copy(new THREE.Vector3(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll))); cam.lookAt(...s.target);
  cam.fov = s.fov; cam.near = 0.03; cam.far = 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  W.update(F, cam);

  const camD = W.chars.worldToLocal(cam.position.clone()), cD: V3 = [camD.x, camD.y, camD.z], lampD = toD(LAMP.pos);
  useLayoutEffect(() => {
    const gs = POSES.map((c) => {
      const pose = c.pose(F), toCam = new THREE.Vector3(cD[0] - pose.hips[0], cD[1] - pose.hips[1] - 1.5, cD[2] - pose.hips[2]).normalize(), jt = solvePose(pose, toCam);
      const head: V3 = [jt.head.x, jt.head.y, jt.head.z];
      // rule 3: the face is shaded by the lamp AS SEEN BY THE TURNED HEAD (acting.ts faceLight), every frame
      const env: Env = { cam: cD, light: faceLight(pose.head?.turn ?? pose.turn, head, cD, lampD), shadow: "#0a1026", shadowStrength: 0.5, shadowLength: 1.0 };
      const g = buildCharacter(pose, c.style, env); if (skeleton) addSkeletonOverlay(g); return g; });
    gs.forEach((g) => W.chars.add(g));
    W.siteLight(W.chars);
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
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

export const OkeneWashroom: React.FC<OkeneProps> = ({ skeleton, captions = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#081634" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 87.7, near: 0.03, far: 40 }}>
      <Inner skeleton={skeleton ?? skeletonDebugDefault()} />
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(4,8,30,0.3) 100%)", pointerEvents: "none" }} />
    {captions && <Captions />}
  </AbsoluteFill>
);
