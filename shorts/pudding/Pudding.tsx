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
import { applySiteLight, PAINT_RES } from "../../kit/character/paint";
import { mountWorld, SUN_DIR } from "./world";
import { actorsAt, faceLight, cardPose, tiltOf } from "./acting";
import { camAt, WIDTH, HEIGHT, D_SCALE, INDOOR, stageAt } from "./layout";
import { InkPass } from "./inkpass";
import { LensBlur, dofAt, markCard } from "./lensblur";
import { DOF } from "./dof";

/** the kit's flat contact-shadow blobs (a 1×1 plane laid in XZ, depthWrite off): they belong to the floor, not to the tilted card */
const isFloorShadow = (o: THREE.Object3D) => {
  const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || m.material.depthWrite !== false) return false;
  const g = m.geometry as THREE.PlaneGeometry; if (g.type !== "PlaneGeometry" || g.parameters.width !== 1 || g.parameters.height !== 1) return false;
  if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox!.max.y - g.boundingBox!.min.y < 1e-6;
};

/** RULES.md §4 crispness: 1.5× supersampling (1620x2880 drawn, 1080x1920 out); ink width and lens CoC scale with the drawing buffer */
export const RENDER_DPR = 1.5;
PAINT_RES.face = 2048;   // RULES.md §4: 2048² face canvas (eyes, mouth, face ink razor-sharp in motion)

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
    const built = actorsAt(F).map((a) => {
      // RULES.md §4: rigid head on the neck pivot (cardPose) + the high-angle tilt (tiltOf): the card is built in its own tilted frame for
      // the camera brought into that frame, then the frame is turned back about the floor between its feet; the flat contact shadows
      // stay on the real floor (they leave the tilted card)
      const pose = cardPose(a.pose, F), T = tiltOf(pose, camD), cL = T.toLocal(camD);
      const toCam = new THREE.Vector3(cL[0] - pose.hips[0], cL[1] - pose.hips[1] - 1.5, cL[2] - pose.hips[2]).normalize(), jt = solvePose(pose, toCam);
      const head: V3 = [jt.head.x, jt.head.y, jt.head.z], sunL = SUN_DIR.clone().applyQuaternion(T.qi).multiplyScalar(400);
      const light = faceLight(pose.head?.turn ?? pose.turn, head, cL, [head[0] + sunL.x, head[1] + sunL.y, head[2] + sunL.z]);   // the face shade follows the head's turn
      const env: Env = { cam: cL, light, shadow: "#3d4f8a", shadowStrength: 0.5, shadowLength: 1.1 };
      const g = buildCharacter(pose, a.cast.style, env);
      if (skeleton) addSkeletonOverlay(g);
      const card = new THREE.Group(); card.quaternion.copy(T.q); card.position.copy(T.piv).sub(T.piv.clone().applyQuaternion(T.q)); card.add(g);
      const flat = new THREE.Group(); flat.position.copy(g.position); flat.scale.copy(g.scale); flat.quaternion.copy(g.quaternion);
      g.children.filter(isFloorShadow).forEach((m) => flat.add(m));
      chars.add(card, flat); card.updateMatrixWorld(true);
      markCard(card, chars.localToWorld(T.toWorld(jt.head)));   // house rule 18: the lens sees the whole card at its eyes' depth
      return { g, card, flat };
    });
    const indoor = INDOOR[stageAt(F)];
    applySiteLight(chars, { color: indoor ? "#fff4e4" : "#fff6ea", ambient: indoor ? "#d8d2f0" : "#c4d4f4", lamps: [] });
    invalidate();
    return () => built.forEach(({ g, card, flat }) => { chars.remove(card, flat); disposeCharacter(g); });
  });
  return <>{lens ? <LensBlur afterInk cInf={dof.cInf} focus={() => focus.p} /> : null}</>;
};

export const PuddingShort: React.FC<PuddingProps> = ({ skeleton, lens = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#8fd0ff" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} dpr={RENDER_DPR} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 50, near: 0.05, far: 1500 }}>
      <InkPass />
      <Inner skeleton={skeleton ?? skeletonDebugDefault()} lens={lens} />
    </ThreeCanvas>
  </AbsoluteFill>
);
