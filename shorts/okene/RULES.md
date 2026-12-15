# Rules of this short (every note from the user is a numbered rule; measurable ones are checks in `checks.ts`)

1. **Test renders at half size: 540x960** (`--scale=0.5`). Checkpoint stills too. *(render flag; the composition is 1080x1920)*
2. **Final render 1080x1920 at 30 fps.** *(check `FORMAT`: layout.ts WIDTH/HEIGHT/FPS)*
3. **Face shading follows the turn.** The light the face is shaded with is recomputed every frame from the lamp position, the head
   position and the head's real turn (`faceLight()` in `acting.ts`): when the head turns towards a lamp the lit side grows, when it
   turns away the crescent of shade moves across the face. *(checks `FACE LIGHT`: on every frame the face light differs from the raw
   lamp direction by exactly the head's turn away from the camera (± 1°), and a head sweep moves the lit side monotonically)*
4. **No clipping: proper depth (Z) offset.** No head or body pokes into a wall, the inverted floor, the toilet, the sink or any prop;
   seated or leaning characters keep their head off the seat back or the wall behind them. *(checks `CLEAR`: head ball (radius + ink ring)
   ≥ 3 cm from every wall, the top, the sink, the toilet and the clock; body capsule ≥ 3 cm from the door, the toilet and the crate edges)*
5. **Never frozen.** Harrison shivers and breathes in every frame he is on screen. *(check `ALIVE`: his head moves ≥ 1 mm between any two
   consecutive frames)*
6. **Stop rule (checkpoint 3):** no video renders until the set still is approved.
   *(lifted 2026-12: set still approved; the final was rendered straight at 1080x1920 because every check passed)*
7. **Harrison's skin is a realistic warm dark brown** (`BROWN_SKIN #7a4a2e` in `cast.ts`), in the flat card style, still shaded by the
   turn-aware face light of rule 3. The kit draws the "O" eye's white in the skin colour, so he is built light (white eyes) and only the
   head-skin material is swapped after the build (`brownSkin()` in `gear.ts`, lit with the same face-light vector). *(kit/ unchanged)*
8. **The approved checkpoint-3 choices:** the 3D wall clock spins (no overlay), the cross-section is painted arrows with no text, the
   hatch slam at the end matches the door slam at f0 (loop), the exact voice and script are kept. *(checks `CUTS`, `BEAT`)*
9. **Seated in the bell, the head keeps air to the curved wall** (rule 4 for a seat with no chair back): he sits over the middle of the
   bench and leans forward. *(checks `CLEAR bell · head ↔ curved wall`, `back ↔ curved wall`, `seat over the bench`, `TOUCH seat`)*
