import React from 'react';
import {Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Backdrop} from '../components/Backdrop';
import {MiniIndexScreen} from '../components/MiniIndexScreen';
import {PHONE_OUTER_WIDTH, PhoneMockup, TapCursor} from '../components/PhoneMockup';
import {SceneHeadline} from '../components/SceneHeadline';
import {COLORS, FONT_FAMILY, SAFE_ZONE} from '../theme';

interface Scene2SquadProps {
  durationInFrames: number;
}

export const Scene2Squad: React.FC<Scene2SquadProps> = ({durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const tapFrame = Math.round(durationInFrames * 0.38);
  const isFiltered = frame >= tapFrame;

  const enterProgress = spring({
    frame,
    fps,
    from: 0,
    to: 1,
    config: {damping: 15, stiffness: 170},
  });

  const rotateY = interpolate(frame, [0, durationInFrames], [-11, -2.5], {
    extrapolateRight: 'clamp',
  });
  const rotateX = interpolate(frame, [0, 30], [6, 1.5], {
    extrapolateRight: 'clamp',
  });
  const translateY = (1 - enterProgress) * 60;

  const badgeSpring = isFiltered
    ? spring({
        frame: frame - tapFrame,
        fps,
        from: 0,
        to: 1,
        config: {damping: 12, stiffness: 250},
      })
    : 0;

  return (
    <div style={{position: 'relative', width: '100%', height: '100%', fontFamily: FONT_FAMILY, overflow: 'hidden'}}>
      <Backdrop accent="indigo" />
      <SceneHeadline badge="01 · 固定开黑小队" title="一次入队 · 首页零延迟秒切" />

      <Sequence from={tapFrame} layout="none">
        <Audio src={staticFile('sfx/tap.wav')} volume={0.22} />
      </Sequence>

      <div
        style={{
          position: 'absolute',
          left: SAFE_ZONE.CENTER_X - PHONE_OUTER_WIDTH / 2,
          top: 332,
        }}
      >
        <PhoneMockup
          title="Ready 了吗"
          rotateY={rotateY}
          rotateX={rotateX}
          scale={0.97}
          translateY={translateY}
          glowColor={isFiltered ? COLORS.readyGreen : COLORS.indigoAccent}
          glowOpacity={isFiltered ? 0.44 : 0.34}
        >
          <MiniIndexScreen
            selectedSquadId={isFiltered ? 'sq-menggong' : ''}
            switchFrame={tapFrame}
          />
          {/* 点击「猛攻小分队」胶囊 */}
          <TapCursor x={108} y={142} triggerFrame={tapFrame} color={COLORS.readyGreen} />
        </PhoneMockup>

        {/* 秒切反馈角标（置于 Hero 右侧空白区，不遮挡 Tabs 与头像） */}
        {badgeSpring > 0.01 && (
          <div
            style={{
              position: 'absolute',
              right: 26,
              top: 148,
              padding: '8px 16px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
              color: '#ffffff',
              fontSize: 20,
              fontWeight: 800,
              boxShadow: '0 8px 22px rgba(22,163,74,0.48)',
              transform: `scale(${0.75 + badgeSpring * 0.25}) rotate(2deg)`,
              opacity: badgeSpring,
              whiteSpace: 'nowrap',
            }}
          >
            ⚡ 0ms 秒切 · 直达
          </div>
        )}
      </div>
    </div>
  );
};
