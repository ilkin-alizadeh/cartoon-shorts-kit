// The Air Pocket · what the kit's character system does not draw, added AFTER buildCharacter (kit/ is not changed):
//  1. Harrison's warm dark brown skin (user note, checkpoint 3): the head's skin material is swapped, the face card (eyes, mouth) stays as drawn.
//  2. the divers' gear (mask, tank, fins) and their yellow torches, placed from the solved joints.
import * as THREE from "three";
import { paintMat } from "../../kit/character/paint";
import type { Joints, V3 } from "../../kit/character/skeleton";
import { HARRISON, BROWN_SKIN, BROWN_SHADE } from "./cast";

// ---------- 1. the skin ----------
const brownCache = new Map<string, THREE.ShaderMaterial>();
const lightRef = paintMat({ color: HARRISON.style.skin, light: [0, 0, 1] }).uniforms.uColor.value as THREE.Vector3;
/** swaps the head-skin material of a built Harrison for the brown one, lit by the SAME face light (rule 3). Returns how many meshes changed (1 expected). */
export function brownSkin(g: THREE.Object3D, light: V3): number {
  const key = light.join(",");
  let m = brownCache.get(key);
  if (!m) { m = paintMat({ color: BROWN_SKIN, shade: BROWN_SHADE, bright: 0.012, rim: 0.05, paint: 0.3, light }); brownCache.set(key, m); }
  let n = 0;
  g.traverse((o) => { const me = o as THREE.Mesh, u = (me.material as THREE.ShaderMaterial | undefined)?.uniforms;
    if (!me.isMesh || !u?.uColor || u.uUseMap?.value) return;
    if ((u.uColor.value as THREE.Vector3).distanceTo(lightRef) < 1e-4) { me.material = m!; n++; } });
  return n;
}

// ---------- 2. diver gear (in the characters' group, D units) ----------
const M = {
  yellow: new THREE.MeshStandardMaterial({ color: "#f2c230", roughness: 0.45, emissive: new THREE.Color("#3a2a00"), emissiveIntensity: 0.4 }),
  black: new THREE.MeshStandardMaterial({ color: "#121520", roughness: 0.7 }),
  glass: new THREE.MeshStandardMaterial({ color: "#9fd8ff", transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false }),
  lens: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3c0").multiplyScalar(3), toneMapped: false }),
};
const G = { tank: new THREE.CylinderGeometry(0.17, 0.17, 0.8, 18), cap: new THREE.SphereGeometry(0.17, 18, 10), ring: new THREE.TorusGeometry(0.25, 0.045, 8, 24), pane: new THREE.CircleGeometry(0.25, 24),
  fin: new THREE.BoxGeometry(0.26, 0.03, 0.62), torch: new THREE.CylinderGeometry(0.07, 0.09, 0.42, 14), lens: new THREE.CircleGeometry(0.085, 16) };
const along = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); };

/** adds mask, tank, fins and a torch to a built diver; returns the torch's lens position and beam direction (group space, D) */
export function diverGear(g: THREE.Object3D, jt: Joints, toCam: THREE.Vector3, aim: THREE.Vector3) {
  // tank on the back, along the spine
  const s0 = jt.spine(0.45).p, s1 = jt.spine(0.95).p, back = jt.front.clone().multiplyScalar(-0.5);
  const tank = new THREE.Mesh(G.tank, M.yellow); along(tank, s0.clone().add(back), s1.clone().add(back)); g.add(tank);
  const cap = new THREE.Mesh(G.cap, M.yellow); cap.position.copy(s1).add(back).addScaledVector(jt.spine(0.95).tan, 0.38); g.add(cap);
  // mask: a yellow ring + glass, on the face side of the head, facing the camera (the face card is a billboard too)
  const mp = jt.head.clone().addScaledVector(toCam, 0.7).add(new THREE.Vector3(0, -0.02, 0));   // just in front of the face card (≈0.6 D ahead of the head)
  const ring = new THREE.Mesh(G.ring, M.yellow); ring.position.copy(mp); ring.scale.set(1.25, 0.8, 1); ring.lookAt(mp.clone().add(toCam)); ring.renderOrder = 6; g.add(ring);
  const pane = new THREE.Mesh(G.pane, M.glass); pane.position.copy(mp); pane.scale.set(1.25, 0.8, 1); pane.lookAt(mp.clone().add(toCam)); pane.renderOrder = 7; g.add(pane);
  // fins at the feet, along the toe direction
  for (const [ank, toe] of [[jt.ankleR, jt.toeR], [jt.ankleL, jt.toeL]]) { const f = new THREE.Mesh(G.fin, M.black), d = toe.clone().sub(ank).normalize();
    f.position.copy(toe).addScaledVector(d, 0.2); f.lookAt(f.position.clone().add(d)); g.add(f); }
  // torch in the right hand, pointing at `aim`
  const dir = aim.clone().sub(jt.handR).normalize(), torch = new THREE.Mesh(G.torch, M.yellow); torch.position.copy(jt.handR).addScaledVector(dir, 0.12);
  torch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(torch);
  const lensP = jt.handR.clone().addScaledVector(dir, 0.34), lens = new THREE.Mesh(G.lens, M.lens); lens.position.copy(lensP); lens.lookAt(lensP.clone().add(dir)); g.add(lens);
  return { lens: lensP, dir };
}

// ---------- the torch beam: a spot light + a soft additive cone, owned by the set (fixed light count: no shader rebuilds) ----------
const coneMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uK: { value: 1 } },
  vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform float uK; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); float a = pow(vY, 1.6) * e * 0.22 * uK; gl_FragColor = vec4(vec3(1.0,0.86,0.45)*a, a); }`,
});
export class Beam {
  spot: THREE.SpotLight; cone: THREE.Mesh;
  constructor(parent: THREE.Object3D, len = 4, shadow = false) {
    this.spot = new THREE.SpotLight("#fff0b0", 0, 0, 0.32, 0.5, 1.6); this.spot.castShadow = shadow; if (shadow) { this.spot.shadow.mapSize.set(1024, 1024); this.spot.shadow.bias = -0.002; }
    parent.add(this.spot, this.spot.target);
    const geo = new THREE.ConeGeometry(Math.tan(0.3) * len, len, 24, 1, true); geo.translate(0, -len / 2, 0);   // apex at the origin, opening along −y
    this.cone = new THREE.Mesh(geo, coneMat()); this.cone.renderOrder = 8; parent.add(this.cone);
    this.off();
  }
  off() { this.spot.intensity = 0; this.cone.visible = false; }
  /** world positions */
  set(from: THREE.Vector3, dir: THREE.Vector3, intensity: number, k = 1) {
    this.spot.position.copy(from); this.spot.target.position.copy(from.clone().addScaledVector(dir, 2)); this.spot.intensity = intensity;
    this.spot.target.updateMatrixWorld(); this.cone.visible = k > 0.01; this.cone.position.copy(from);
    this.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize()); (this.cone.material as THREE.ShaderMaterial).uniforms.uK.value = k;
  }
}
