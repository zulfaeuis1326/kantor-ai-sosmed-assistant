import React from "react";
import { Composition, registerRoot } from "remotion";
import { FPS, Movie, totalFrames } from "./Movie";

function Root() {
  return (
    <Composition id="Konten" component={Movie} fps={FPS} width={1080} height={1920} durationInFrames={FPS}
      defaultProps={{ scenes: [], sub: true, mediaBase: "/api/media/", query: "" }}
      calculateMetadata={({ props }) => ({ durationInFrames: totalFrames(props.scenes) })} />
  );
}
registerRoot(Root);
