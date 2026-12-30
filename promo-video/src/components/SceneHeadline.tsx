import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONT_FAMILY, SAFE_ZONE} from '../theme';

interface SceneHeadlineProps {
  badge: string;
  title: string;
  accentColor?: string;
}

export const SceneHeadline: React.FC<SceneHeadlineProps> = ({
  badge,
  title,
  accentColor = COLORS.readyGreenBright,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const slideY = spring({
    frame,
    fps,
    from: -22,
    to: 0,
    config: {damping: 16, stiffness: 220},
  });

  const opacity = interpolate(frame, [0, 7], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        top: SAFE_ZONE.TOP + 6, // y = 181px，严格 >= 170px
        left: SAFE_ZONE.CENTER_X - SAFE_ZONE.CONTENT_MAX_WIDTH / 2,
        width: SAFE_ZONE.CONTENT_MAX_WIDTH,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        transform: `translateY(${slideY}px)`,
        opacity,
        zIndex: 120,
        fontFamily: FONT_FAMILY,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          padding: '6px 20px',
          borderRadius: 999,
          backgroundColor: 'rgba(79, 70, 229, 0.28)',
          border: `1.5px solid ${accentColor}88`,
          color: accentColor,
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: 1.4,
        }}
      >
        {badge}
      </div>
      <div
        style={{
          fontSize: 50,
          fontWeight: 900,
          color: '#ffffff',
          letterSpacing: 0.8,
          textAlign: 'center',
          lineHeight: 1.15,
          textShadow: '0 6px 24px rgba(15, 23, 42, 0.72)',
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </div>
    </div>
  );
};
