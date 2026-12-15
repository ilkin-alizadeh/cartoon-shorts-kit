// The Air Pocket · the compositions Remotion can see: the whole short (Okene), its no-caption twin for the checkers, and the checkpoint-3 washroom.
import React from "react";
import { Composition } from "remotion";
import { Okene, OkeneWashroom } from "./Okene";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="Okene" component={Okene} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true }} />
    <Composition id="OkeneNoCaptions" component={Okene} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false }} />
    <Composition id="OkeneSkeleton" component={Okene} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: false }} />
    <Composition id="OkeneWashroom" component={OkeneWashroom} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true }} />
    <Composition id="OkeneWashroomNoCaptions" component={OkeneWashroom} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false }} />
    <Composition id="OkeneWashroomSkeleton" component={OkeneWashroom} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: false }} />
  </>
);
