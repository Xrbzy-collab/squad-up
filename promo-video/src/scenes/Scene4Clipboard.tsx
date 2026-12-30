import React from 'react';
import {Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Backdrop} from '../components/Backdrop';
import {MiniIndexScreen} from '../components/MiniIndexScreen';
import {PHONE_OUTER_WIDTH, PhoneMockup, TapCursor} from '../components/PhoneMockup';
import {SceneHeadline} from '../components/SceneHeadline';
import {COLORS, FONT_FAMILY, SAFE_ZONE} from '../theme';

interface Scene4ClipboardProps {
  durationInFrames: number;
}

export const Scene4Clipboard: React.FC<Scene4ClipboardProps> = ({durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const bannerEnterAt = Math.round(durationInFrames * 0.24);
  const zoomStartAt = Math.round(durationInFrames * 0.22);
  const tapJoinAt = Math.round(durationInFrames * 0.74);

  const zoomProgress = spring({
    frame: Math.max(0, frame - zoomStartAt),
    fps,
    from: 0,
    to: 1,
    config: {damping: 16, stiffness: 130},
  });

  const phoneScale = interpolate(zoomProgress, [0, 1], [0.95, 1.3]);
  const phoneTranslateY = interpolate(zoomProgress, [0, 1], [0, -245]);
  const dimUpper = interpolate(zoomProgress, [0, 1], [0, 0.56]);

  // 顶部模拟「已复制群口令」轻提示条
  const clipPillSpring =
    frame < bannerEnterAt + 14
      ? spring({
          frame,
          fps,
          from: 0,
          to: 1,
          config: {damping: 15, stiffness: 220},
        })
      : interpolate(frame, [bannerEnterAt + 14, bannerEnterAt + 24], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const pulseAfterTap =
    frame >= tapJoinAt
      ? interpolate(frame, [tapJoinAt, tapJoinAt + 18], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <div style={{position: 'relative', width: '100%', height: '100%', fontFamily: FONT_FAMILY, overflow: 'hidden'}}>
      <Backdrop accent="green" />
      <SceneHeadline
        badge="03 · 剪贴板识别"
        title="复制群口令 · 底部浮条一键进房"
        accentColor={COLORS.readyGreenBright}
      />

      <Sequence from={bannerEnterAt} layout="none">
        <Audio src={staticFile('sfx/pop.wav')} volume={0.22} />
      </Sequence>
      <Sequence from={tapJoinAt} layout="none">
        <Audio src={staticFile('sfx/tap.wav')} volume={0.24} />
      </Sequence>
      <Sequence from={tapJoinAt + 3} layout="none">
        <Audio src={staticFile('sfx/ready.wav')} volume={0.18} />
      </Sequence>

      {/* 手机特写视口（严格裁切在顶部标题下方 y >= 332，避免遮挡标题） */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 326,
          height: 1120,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: SAFE_ZONE.CENTER_X - PHONE_OUTER_WIDTH / 2,
            top: 8,
          }}
        >
          <PhoneMockup
            title="Ready 了吗"
            scale={phoneScale}
            translateY={phoneTranslateY}
            glowColor={COLORS.readyGreen}
            glowOpacity={0.36 + pulseAfterTap * 0.28}
          >
            <MiniIndexScreen
              selectedSquadId="sq-menggong"
              showClipboardBanner
              bannerEnterFrame={bannerEnterAt}
              bannerTapFrame={tapJoinAt}
              dimUpperRatio={dimUpper}
            />
            {/* 点击底部悬浮条的「进房」按钮 */}
            <TapCursor x={306} y={580} triggerFrame={tapJoinAt} color={COLORS.readyGreen} />
          </PhoneMockup>
        </div>

        {/* 顶部柔暗过渡遮罩，让局部放大自然衔接到标题区 */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 110,
            background:
              'linear-gradient(180deg, rgba(11,10,31,0.95) 0%, rgba(11,10,31,0.45) 55%, rgba(11,10,31,0) 100%)',
          }}
        />
      </div>

      {/* 顶部模拟「已复制群口令」轻提示 */}
      {clipPillSpring > 0.02 && (
        <div
          style={{
            position: 'absolute',
            top: 344,
            left: SAFE_ZONE.CENTER_X - 310,
            width: 620,
            display: 'flex',
            justifyContent: 'center',
            opacity: clipPillSpring,
            transform: `translateY(${(1 - clipPillSpring) * -18}px)`,
            zIndex: 180,
          }}
        >
          <div
            style={{
              padding: '14px 28px',
              borderRadius: 999,
              backgroundColor: 'rgba(17, 24, 39, 0.94)',
              border: '1.5px solid rgba(74, 222, 128, 0.55)',
              color: '#bbf7d0',
              fontSize: 28,
              fontWeight: 700,
              boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
              whiteSpace: 'nowrap',
            }}
          >
            已复制群口令：房间号 #5830
          </div>
        </div>
      )}

      {/* 局部放大说明角标（置于悬浮条正上方，不遮挡卡片主信息） */}
      {frame >= bannerEnterAt + 6 && (
        <div
          style={{
            position: 'absolute',
            top: 942,
            left: SAFE_ZONE.CENTER_X - 300,
            width: 600,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 160,
          }}
        >
          <div
            style={{
              padding: '10px 26px',
              borderRadius: 999,
              backgroundColor: 'rgba(22, 163, 74, 0.96)',
              color: '#ffffff',
              fontSize: 26,
              fontWeight: 800,
              boxShadow: '0 10px 26px rgba(22,163,74,0.48)',
              whiteSpace: 'nowrap',
            }}
          >
            ↓ 自动识别剪贴板 · 一键弹出 #5830
          </div>
        </div>
      )}
    </div>
  );
};
