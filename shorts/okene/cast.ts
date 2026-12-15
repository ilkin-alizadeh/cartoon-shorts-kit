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
