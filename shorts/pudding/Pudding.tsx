// The Pudding Guy · THE SHORT: nine stages mounted once; every frame: camera (layout SHOTS) → the world (only the current stage shows) →
// the cast (2D cards, face light recomputed from the head's real turn, each MARKED for the lens at its eyes' depth) → the comic ink
// pass (inkpass.tsx, copied unchanged from the bridge short) → the thin-lens blur on the chosen beats (lensblur.tsx, unchanged).
// No captions, no text, no overlays: the user adds captions in CapCut.
//   npx remotion studio shorts/pudding/index.ts
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { solvePose, type V3 } from "../../kit/character/skeleton";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { applySiteLight } from "../../kit/character/paint";
import { mountWorld, SUN_DIR } from "./world";
import { actorsAt, faceLight } from "./acting";
import { camAt, WIDTH, HEIGHT, D_SCALE, INDOOR, stageAt } from "./layout";
import { InkPass } from "./inkpass";
import { LensBlur, dofAt, markCard } from "./lensblur";
import { DOF } from "./dof";

export type PuddingProps = { skeleton?: boolean; lens?: boolean };

const Inner: React.FC<{ skeleton: boolean; lens: boolean }> = ({ skeleton, lens }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, invalidate, advance } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => mountWorld(scene, gl), [scene, gl]);
  const chars = useMemo(() => { const g = new THREE.Group(); g.scale.setScalar(D_SCALE); scene.add(g); return g; }, [scene]);
  const [handle] = useState(() => delayRender("textures"));
  const [ready, setReady] = useState(false);
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); } setReady(true); })(); }, [W]);
  useEffect(() => { if (!ready) return; requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); }, [ready, handle, advance]);

  const s = camAt(F), fwd = new THREE.Vector3(...s.target).sub(new THREE.Vector3(...s.pos)).normalize();
  cam.position.set(...s.pos); cam.up.copy(new THREE.Vector3(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll))); cam.lookAt(...s.target);
  // near plane follows the shot (house rule 10): 3 cm only for macros, up to 30 cm otherwise
  const dist = Math.hypot(s.target[0] - s.pos[0], s.target[1] - s.pos[1], s.target[2] - s.pos[2]);
  cam.fov = s.fov; cam.near = Math.min(0.3, Math.max(0.03, 0.12 * dist)); cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  W.update(F, cam);
  const dof = dofAt(DOF, F);
  const focus = useMemo(() => ({ p: [0, 0, 0] as [number, number, number] }), []);
  focus.p = (dof.focus ?? s.target) as [number, number, number];

  useLayoutEffect(() => {
    const camD: V3 = [cam.position.x / D_SCALE, cam.position.y / D_SCALE, cam.position.z / D_SCALE];
    const sunP = (h: V3): V3 => [h[0] + SUN_DIR.x * 400, h[1] + SUN_DIR.y * 400, h[2] + SUN_DIR.z * 400];
    const built = actorsAt(F).map((a) => {
      const pose = a.pose(F), toCam = new THREE.Vector3(camD[0] - pose.hips[0], camD[1] - pose.hips[1] - 1.5, camD[2] - pose.hips[2]).normalize(), jt = solvePose(pose, toCam);
      const head: V3 = [jt.head.x, jt.head.y, jt.head.z];
      const light = faceLight(pose.head?.turn ?? pose.turn, head, camD, sunP(head));   // the face shade follows the head's turn
      const env: Env = { cam: camD, light, shadow: "#3d4f8a", shadowStrength: 0.5, shadowLength: 1.1 };
      const g = buildCharacter(pose, a.cast.style, env);
      if (skeleton) addSkeletonOverlay(g);
      chars.add(g); g.updateMatrixWorld(true);
      markCard(g, chars.localToWorld(jt.head.clone()));   // house rule 18: the lens sees the whole card at its eyes' depth
      return g;
    });
    const indoor = INDOOR[stageAt(F)];
    applySiteLight(chars, { color: indoor ? "#fff4e4" : "#fff6ea", ambient: indoor ? "#d8d2f0" : "#c4d4f4", lamps: [] });
    invalidate();
    return () => built.forEach((g) => { chars.remove(g); disposeCharacter(g); });
  });
  return <>{lens ? <LensBlur afterInk cInf={dof.cInf} focus={() => focus.p} /> : null}</>;
};

export const PuddingShort: React.FC<PuddingProps> = ({ skeleton, lens = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#8fd0ff" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 50, near: 0.05, far: 1500 }}>
      <InkPass />
      <Inner skeleton={skeleton ?? skeletonDebugDefault()} lens={lens} />
    </ThreeCanvas>
  </AbsoluteFill>
);
