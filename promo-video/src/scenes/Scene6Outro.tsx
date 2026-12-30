import React from 'react';
import {
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {CLIPS_MANIFEST} from '../generated/clips-manifest';
import {Backdrop} from '../components/Backdrop';
import {COLORS, FONT_FAMILY, SAFE_ZONE} from '../theme';

interface Scene6OutroProps {
  durationInFrames: number;
}

const PARTICLES = Array.from({length: 22}, (_, i) => {
  const angle = (i / 22) * Math.PI * 2;
  const radius = 260 + (i % 3) * 95;
  return {
    id: i,
    startX: Math.cos(angle) * radius,
    startY: Math.sin(angle) * radius,
    size: 6 + (i % 4) * 3,
    color: i % 2 === 0 ? COLORS.readyGreenBright : COLORS.indigoLight,
  };
});

export const Scene6Outro: React.FC<Scene6OutroProps> = ({durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const logoClip = CLIPS_MANIFEST.logo;

  const lockStart = logoClip.available ? Math.round(durationInFrames * 0.35) : 0;
  const contentOpacity = logoClip.available
    ? interpolate(frame, [lockStart, lockStart + 18], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;

  const logoPop = spring({
    frame: Math.max(0, frame - lockStart),
    fps,
    from: 0.72,
    to: 1,
    config: {damping: 12, stiffness: 210},
  });

  const particleConverge = interpolate(frame, [0, 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ctaPulse = 1 + Math.sin(frame / 6) * 0.028;

  return (
    <div style={{position: 'relative', width: '100%', height: '100%', fontFamily: FONT_FAMILY, overflow: 'hidden'}}>
      <Sequence from={0} layout="none">
        <Audio src={staticFile('sfx/whoosh.wav')} volume={0.2} />
      </Sequence>
      <Sequence from={Math.round(durationInFrames * 0.25)} layout="none">
        <Audio src={staticFile('sfx/ready.wav')} volume={0.18} />
      </Sequence>

      {logoClip.available && logoClip.src ? (
        <>
          <OffthreadVideo
            src={staticFile(logoClip.src)}
            volume={0.32}
            style={{width: '100%', height: '100%', objectFit: 'cover'}}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `rgba(11, 10, 31, ${0.42 + contentOpacity * 0.38})`,
            }}
          />
        </>
      ) : (
        <Backdrop accent="green" />
      )}

      {/* 粒子聚拢成发光 Logo 兜底 */}
      {!logoClip.available && (
        <div
          style={{
            position: 'absolute',
            left: SAFE_ZONE.CENTER_X,
            top: 560,
            width: 0,
            height: 0,
            pointerEvents: 'none',
          }}
        >
          {PARTICLES.map((p) => {
            const x = p.startX * (1 - particleConverge);
            const y = p.startY * (1 - particleConverge);
            const op = interpolate(particleConverge, [0, 0.2, 0.85, 1], [0, 0.9, 0.8, 0]);
            return (
              <div
                key={p.id}
                style={{
                  position: 'absolute',
                  left: x - p.size / 2,
                  top: y - p.size / 2,
                  width: p.size,
                  height: p.size,
                  borderRadius: p.size,
                  backgroundColor: p.color,
                  boxShadow: `0 0 18px ${p.color}`,
                  opacity: op,
                }}
              />
            );
          })}
        </div>
      )}

      {/* 品牌锁版核心区（全部严格处于安全区 y=330..1360px 内，留出下方字幕区） */}
      <div
        style={{
          position: 'absolute',
          top: 370,
          left: SAFE_ZONE.CENTER_X - SAFE_ZONE.CONTENT_MAX_WIDTH / 2,
          width: SAFE_ZONE.CONTENT_MAX_WIDTH,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: contentOpacity,
          transform: `scale(${logoPop})`,
        }}
      >
        <div style={{position: 'relative', width: 280, height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div
            style={{
              position: 'absolute',
              inset: -24,
              borderRadius: 90,
              background:
                'radial-gradient(circle, rgba(34,197,94,0.45) 0%, rgba(79,70,229,0.22) 55%, rgba(0,0,0,0) 75%)',
              filter: 'blur(26px)',
            }}
          />
          <Img
            src={staticFile('logo.png')}
            style={{
              width: 248,
              height: 248,
              borderRadius: 58,
              boxShadow: '0 24px 60px rgba(0,0,0,0.6), 0 0 38px rgba(34,197,94,0.34)',
              border: '3px solid rgba(255,255,255,0.26)',
            }}
          />
        </div>

        <div
          style={{
            marginTop: 34,
            fontSize: 88,
            fontWeight: 900,
            color: '#ffffff',
            letterSpacing: 2,
            lineHeight: 1.08,
            textShadow: '0 8px 32px rgba(0,0,0,0.55)',
          }}
        >
          Ready 了吗
        </div>
        <div
          style={{
            marginTop: 18,
            fontSize: 34,
            fontWeight: 600,
            color: '#c7d2fe',
            letterSpacing: 1,
          }}
        >
          专为熟人开黑打造的轻量神器
        </div>

        {/* 核心特性标签 */}
        <div
          style={{
            marginTop: 42,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 16,
          }}
        >
          {['固定小队秒切', '18 项预设活动', '微信准时叫醒'].map((tag) => (
            <div
              key={tag}
              style={{
                padding: '12px 24px',
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.09)',
                border: '1.5px solid rgba(165,180,252,0.36)',
                color: '#eef2ff',
                fontSize: 27,
                fontWeight: 700,
              }}
            >
              {tag}
            </div>
          ))}
        </div>

        {/* 合规互动引导条（无二维码、无直白导流话术） */}
        <div
          style={{
            marginTop: 58,
            padding: '22px 38px',
            borderRadius: 28,
            background: 'linear-gradient(135deg, rgba(34,197,94,0.22) 0%, rgba(79,70,229,0.28) 100%)',
            border: '2px solid rgba(74,222,128,0.68)',
            boxShadow: '0 14px 36px rgba(22,163,74,0.28)',
            transform: `scale(${ctaPulse})`,
            textAlign: 'center',
          }}
        >
          <div style={{fontSize: 32, fontWeight: 900, color: '#4ade80'}}>
            下一版想加什么功能？
          </div>
          <div style={{marginTop: 6, fontSize: 38, fontWeight: 900, color: '#ffffff'}}>
            评论区直接敲 👇
          </div>
        </div>
      </div>
    </div>
  );
};
