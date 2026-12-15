// The Air Pocket · the compositions Remotion can see. For now only set C (the washroom): the other places follow after the set still is approved.
import React from "react";
import { Composition } from "remotion";
import { OkeneWashroom } from "./Okene";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="OkeneWashroom" component={OkeneWashroom} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true }} />
    <Composition id="OkeneWashroomNoCaptions" component={OkeneWashroom} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false }} />
    <Composition id="OkeneWashroomSkeleton" component={OkeneWashroom} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: false }} />
  </>
);
