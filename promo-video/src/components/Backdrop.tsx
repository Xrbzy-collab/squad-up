import React from 'react';
import {useCurrentFrame} from 'remotion';
import {COLORS} from '../theme';

interface BackdropProps {
  accent?: 'indigo' | 'green' | 'amber';
}

export const Backdrop: React.FC<BackdropProps> = ({accent = 'indigo'}) => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame / 45) * 24;
  const driftY = Math.cos(frame / 55) * 20;

  const secondaryColor =
    accent === 'green'
      ? 'rgba(34, 197, 94, 0.24)'
      : accent === 'amber'
        ? 'rgba(245, 158, 11, 0.20)'
        : 'rgba(99, 102, 241, 0.26)';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(circle at 50% 24%, #1e1b4b 0%, ${COLORS.bgDark} 56%, ${COLORS.bgObsidian} 100%)`,
        overflow: 'hidden',
      }}
    >
      {/* 科技感微网格 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(129, 140, 248, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(129, 140, 248, 0.08) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(circle at 50% 45%, black 32%, transparent 82%)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 45%, black 32%, transparent 82%)',
        }}
      />

      {/* 主氛围光团 */}
      <div
        style={{
          position: 'absolute',
          width: 760,
          height: 760,
          borderRadius: 380,
          left: 120 + driftX,
          top: 220 + driftY,
          background: 'radial-gradient(circle, rgba(79,70,229,0.28) 0%, rgba(79,70,229,0) 70%)',
          filter: 'blur(36px)',
        }}
      />

      {/* 辅氛围光团 */}
      <div
        style={{
          position: 'absolute',
          width: 620,
          height: 620,
          borderRadius: 310,
          right: -60 - driftX,
          bottom: 260 - driftY,
          background: `radial-gradient(circle, ${secondaryColor} 0%, rgba(0,0,0,0) 70%)`,
          filter: 'blur(40px)',
        }}
      />
    </div>
  );
};
