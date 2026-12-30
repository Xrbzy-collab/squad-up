import React from 'react';
import {Composition} from 'remotion';
import {PromoVideo} from './PromoVideo';
import {FPS, TOTAL_DURATION_FRAMES} from './generated/voiceover-timing';
import {VIDEO_HEIGHT, VIDEO_WIDTH} from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ReadyLemaDouyinPromo"
        component={PromoVideo}
        durationInFrames={TOTAL_DURATION_FRAMES}
        fps={FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        defaultProps={{
          showSafeZone: false,
        }}
      />
    </>
  );
};
