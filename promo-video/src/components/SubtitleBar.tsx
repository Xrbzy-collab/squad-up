import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONT_FAMILY, SAFE_ZONE} from '../theme';
import type {SceneTiming} from '../generated/voiceover-timing';

interface SubtitleBarProps {
  scenes: SceneTiming[];
}

function renderHighlightedLine(line: string, highlight: string): React.ReactNode {
  if (!highlight || !line.includes(highlight)) {
    return line;
  }
  const idx = line.indexOf(highlight);
  return (
    <>
      {line.slice(0, idx)}
      <span style={{color: COLORS.readyGreenBright}}>{highlight}</span>
      {line.slice(idx + highlight.length)}
    </>
  );
}

export const SubtitleBar: React.FC<SubtitleBarProps> = ({scenes}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const activeScene = scenes.find(
    (s) => frame >= s.startFrame && frame < s.startFrame + s.durationInFrames,
  );
  if (!activeScene) return null;

  const localFrame = frame - activeScene.startFrame;
  const activeCue = activeScene.subtitles.find(
    (c) => localFrame >= c.startFrame && localFrame < c.endFrame,
  );
  if (!activeCue) return null;

  const cueLocal = localFrame - activeCue.startFrame;
  const cueRemain = activeCue.endFrame - localFrame;

  const popScale = spring({
    frame: cueLocal,
    fps,
    from: 0.92,
    to: 1,
    config: {damping: 15, stiffness: 280},
  });

  const opacity = interpolate(
    Math.min(cueLocal, cueRemain),
    [0, 3],
    [0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  const lines = activeCue.text.split('\n').slice(0, 2);

  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE_ZONE.CENTER_X - SAFE_ZONE.CONTENT_MAX_WIDTH / 2,
        width: SAFE_ZONE.CONTENT_MAX_WIDTH,
        bottom: 1920 - SAFE_ZONE.BOTTOM_MAX_Y + 12, // 最低边控制在 y <= 1573px，严格不低于 1585px
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-end',
        pointerEvents: 'none',
        zIndex: 500,
        fontFamily: FONT_FAMILY,
      }}
    >
      <div
        style={{
          maxWidth: SAFE_ZONE.CONTENT_MAX_WIDTH,
          padding: '14px 28px',
          borderRadius: 24,
          backgroundColor: 'rgba(13, 12, 34, 0.86)',
          border: '1.5px solid rgba(165, 180, 252, 0.28)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.42)',
          transform: `scale(${popScale})`,
          opacity,
          textAlign: 'center',
        }}
      >
        {lines.map((line, i) => (
          <div
            key={`${activeCue.startFrame}-${i}`}
            style={{
              fontSize: lines.length === 1 ? 40 : 38,
              lineHeight: 1.32,
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: 0.6,
              textShadow: '0 2px 8px rgba(0,0,0,0.65)',
              whiteSpace: 'nowrap',
            }}
          >
            {renderHighlightedLine(line, activeCue.highlight)}
          </div>
        ))}
      </div>
    </div>
  );
};
