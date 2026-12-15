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
