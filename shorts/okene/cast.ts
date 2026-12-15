// The Air Pocket · THE CAST: data only (style and resting faces). Invented design for a real person: no likeness, no logos.
// Rule (references/character_sheet.md): 2-4 big saturated shapes; at most ONE mark on the face (none here).
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const JACKET = "#F4F1EA", RED = "#D8352A", BTN = "#2B3A6E";

export interface CastMember { id: string; style: Style3; face: Face }

/** HARRISON, the ship's cook: white double-breasted cook's jacket, red neckerchief, short black hair */
export const HARRISON: CastMember = {
  id: "harrison",
  style: {
    stripeA: JACKET, stripeB: JACKET, bandana: RED, dots: RED, skin: "#FFF6EE", skinShade: [0.84, 0.82, 0.95], width: 1.04,
    clothes: [{ t: "plain", color: JACKET },
      { t: "buttons", ang: 0.32, s0: 0.42, s1: 0.86, n: 3, r: 0.035, color: BTN }, { t: "buttons", ang: -0.32, s0: 0.42, s1: 0.86, n: 3, r: 0.035, color: BTN },
      { t: "band", s0: 1.0, s1: 1.12, color: RED }],
    hat: null,
    hair: { color: "#1E1414", theta: 0.62, amp: 0.02, spikes: 0 },
  },
  face: { eyes: "O", mouth: "wavy", brows: { ang: 0.22, height: 0.06 }, eyesY: 0.02 },
};

/** cold and scared, looking up at the air: round eyes, raised brows, a trembling (wavy) mouth */
export const HARRISON_COLD: Face = { eyes: "O", mouth: "wavy", mouthScale: 0.9, brows: { ang: 0.3, height: 0.1 }, eyesY: -0.07 };   // eyes up: he looks up at the air

/** the moment the diver's light hits him: eyes wide, mouth open */
export const HARRISON_GASP: Face = { eyes: "O", mouth: "o", mouthOpen: 0.8, mouthScale: 0.85, brows: { ang: 0.32, height: 0.14 }, eyesY: 0.0 };
/** in the bell: alive, tired relief */
export const HARRISON_RELIEF: Face = { eyes: "arc", mouth: "smile", brows: { ang: -0.08, height: 0.04 }, eyesY: 0.02 };
/** startled (crew glance, diver jerk) */
export const CREW_SHOCK: Face = { eyes: "O", mouth: "o", mouthOpen: 0.7, brows: { ang: 0.3, height: 0.12 } };

/** Harrison's skin (user note 2026-12: a realistic warm dark brown). The kit's "O" eye fills its white with the skin colour,
 *  so he is BUILT with the light skin above (white eyes on the face card) and the skin material is swapped after the build
 *  (see okeneSkin.ts): the face and hands get this tone, the eyes stay white. */
export const BROWN_SKIN = "#7a4a2e", BROWN_SHADE: [number, number, number] = [0.8, 0.74, 0.8];

/** two crewmates in coveralls (row 3): saturated, one orange, one blue, a knit cap each */
const coverall = (c: string, cap: string, seed: number): CastMember => ({
  id: "crew" + seed,
  style: { stripeA: c, stripeB: c, bandana: cap, dots: cap, skin: "#FBF3EA", skinShade: [0.88, 0.86, 0.95], width: 1.08, seed,
    clothes: [{ t: "plain", color: c }, { t: "band", s0: 0.5, s1: 0.58, color: "#E8E26A" }, { t: "band", s0: 0.0, s1: 0.06, color: "#2a2a30" }],
    hat: null, hair: { color: cap, theta: 0.78, amp: 0.0, spikes: 0, vol: 0.06 } },
  face: { eyes: "O", mouth: "o", brows: { ang: 0.2, height: 0.05 } },
});
export const CREW_A = coverall("#E8742A", "#2B3A6E", 11), CREW_B = coverall("#2F6FB8", "#C9302C", 12);

/** the rescue diver: black suit, yellow tank and torch (props), a black hood (hair cap down low) */
export const DIVER: CastMember = {
  id: "diver",
  style: { stripeA: "#1d2230", stripeB: "#1d2230", bandana: "#111", dots: "#111", skin: "#F7EDE2", skinShade: [0.86, 0.84, 0.95], width: 1.06, seed: 21,
    clothes: [{ t: "plain", color: "#1d2230" }, { t: "band", s0: 0.62, s1: 0.7, color: "#F2C230" }],
    hat: null, hair: { color: "#14161d", theta: 1.05, amp: 0.0, spikes: 0, vol: 0.05 } },
  face: { eyes: "O", mouth: "line", brows: { ang: 0.05, height: 0.02 } },
};
