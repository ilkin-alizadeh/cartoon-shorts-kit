// Ol' Ba-Dump · shared materials: cel-shaded (3-step toon ramp) colours for the steel, cars and props, painted signs, small noise helpers.
// The crisp black outline comes from kit/ink.ts (inverted hull) and is added once per built group.
import * as THREE from "three";

/** 3-step ramp: shadow, mid, lit (a cel look that still takes the sun's shadow map) */
const ramp3 = (() => { let t: THREE.DataTexture | null = null; return () => { if (t) return t;
  const d = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]); t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }; })();
const cache = new Map<string, THREE.MeshToonMaterial>();
/** cel material; e = emissive share of the colour (0-1) for things that must read in shade */
export const toon = (color: string, o: { e?: number; vc?: boolean; side?: THREE.Side } = {}) => {
  const k = `${color}|${o.e ?? 0}|${o.vc ?? false}|${o.side ?? 0}`; let m = cache.get(k); if (m) return m;
  m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: ramp3(), vertexColors: !!o.vc, side: o.side ?? THREE.FrontSide });
  if (o.e) { m.emissive = new THREE.Color(color); m.emissiveIntensity = o.e; }
  cache.set(k, m); return m;
};
/** flat unlit colour (signs, glows), never tone mapped */
export const glow = (color: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });

/** a painted sign texture drawn on a canvas: bold lettering (signs are emissive so the sun does not wash them) */
export const signTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
export const signMat = (t: THREE.Texture, k = 0.92) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k), toneMapped: false });
export const FONT = "'DejaVu Sans', 'Arial Black', Arial, sans-serif";

/** seeded noise */
export const hash = (x: number, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const vnoise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv; };
export const fbm = (x: number, y: number, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };

/** the palette of the short */
export const PAL = {
  teal: "#17a6b8", tealDark: "#0d6f86", orange: "#e8482a", orangeDark: "#a92a1c", steel: "#9fb2c2", asphalt: "#4a4c5a", concrete: "#d9cdb8",
  rockA: "#d8643a", rockB: "#f0a868", rockC: "#b8442c", rockD: "#f6d2a0", rockE: "#c9563a", sand: "#eebc82", river: "#1cc7c9", ink: "#141018",
};
