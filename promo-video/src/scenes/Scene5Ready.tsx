import React from 'react';
import {
  Audio,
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
import {MiniRoomScreen} from '../components/MiniRoomScreen';
import {PHONE_OUTER_WIDTH, PhoneMockup, TapCursor} from '../components/PhoneMockup';
import {SceneHeadline} from '../components/SceneHeadline';
import {COLORS, FONT_FAMILY, SAFE_ZONE} from '../theme';

interface Scene5ReadyProps {
  durationInFrames: number;
}

export const Scene5Ready: React.FC<Scene5ReadyProps> = ({durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const notifyAt = Math.round(durationInFrames * 0.21);
  const checkStartAt = Math.round(durationInFrames * 0.41);
  const climaxCutAt = Math.round(durationInFrames * 0.67);

  const isClimax = frame >= climaxCutAt;
  const readyClip = CLIPS_MANIFEST.ready;

  const climaxLocal = Math.max(0, frame - climaxCutAt);
  const stampScale = isClimax
    ? spring({
        frame: climaxLocal,
        fps,
        from: 1.5,
        to: 1,
        config: {damping: 10, stiffness: 280},
      })
    : 1;
  const flashOpacity = isClimax
    ? interpolate(climaxLocal, [0, 2, 9], [0.9, 0.35, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  return (
    <div style={{position: 'relative', width: '100%', height: '100%', fontFamily: FONT_FAMILY, overflow: 'hidden'}}>
      {/* 音效：微信提醒叮咚 + 点名确认 + 逐个亮绿 + 硬切燃点 */}
      <Sequence from={notifyAt} layout="none">
        <Audio src={staticFile('sfx/notify.wav')} volume={0.22} />
      </Sequence>
      <Sequence from={checkStartAt} layout="none">
        <Audio src={staticFile('sfx/tap.wav')} volume={0.22} />
      </Sequence>
      <Sequence from={checkStartAt + 12} layout="none">
        <Audio src={staticFile('sfx/pop.wav')} volume={0.18} />
      </Sequence>
      <Sequence from={checkStartAt + 24} layout="none">
        <Audio src={staticFile('sfx/ready.wav')} volume={0.22} />
      </Sequence>
      <Sequence from={Math.max(0, climaxCutAt - 2)} layout="none">
        <Audio src={staticFile('sfx/whoosh.wav')} volume={0.24} />
      </Sequence>

      {!isClimax ? (
        <>
          <Backdrop accent={frame >= checkStartAt ? 'green' : 'amber'} />
          <SceneHeadline
            badge="04 · 候补 · 提醒 · 点名"
            title={
              frame < notifyAt
                ? '满员自动顺位候补'
                : frame < checkStartAt
                  ? '微信服务通知 · 准时叫醒'
                  : '一键 Ready 点名 · 全员亮绿'
            }
            accentColor={frame >= checkStartAt ? COLORS.readyGreenBright : '#fbbf24'}
          />

          <div
            style={{
              position: 'absolute',
              left: SAFE_ZONE.CENTER_X - PHONE_OUTER_WIDTH / 2,
              top: 332,
            }}
          >
            <PhoneMockup
              title="开黑房间"
              showBack
              scale={0.97}
              rotateY={interpolate(frame, [0, climaxCutAt], [-3, 3], {extrapolateRight: 'clamp'})}
              glowColor={frame >= checkStartAt ? COLORS.readyGreen : COLORS.amber}
              glowOpacity={0.4}
            >
              <MiniRoomScreen
                showNotifyBanner={frame >= notifyAt && frame < checkStartAt + 2}
                notifyEnterFrame={notifyAt}
                isChecking={frame >= checkStartAt}
                checkStartFrame={checkStartAt}
                highlightWaitlist={frame < notifyAt}
              />
              <TapCursor x={188} y={496} triggerFrame={checkStartAt} color={COLORS.readyGreen} />
            </PhoneMockup>
          </div>
        </>
      ) : (
        /* 阶段 2：硬切 Flow 镜头 2 ready.mp4 燃点（未放素材时启用高能 ALL READY 动效兜底） */
        <>
          {readyClip.available && readyClip.src ? (
            <>
              <OffthreadVideo
                src={staticFile(readyClip.src)}
                volume={0.38}
                style={{width: '100%', height: '100%', objectFit: 'cover'}}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg, rgba(11,10,31,0.58) 0%, rgba(11,10,31,0.18) 50%, rgba(11,10,31,0.72) 100%)',
                }}
              />
            </>
          ) : (
            <>
              <Backdrop accent="green" />
              {/* 高燃兜底：放射速度线 + 发光 3/3 ALL READY 能量徽章 */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'repeating-conic-gradient(from 0deg at 50% 48%, rgba(74,222,128,0.12) 0deg 6deg, transparent 6deg 20deg)',
                  transform: `rotate(${climaxLocal * 1.4}deg) scale(1.4)`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: SAFE_ZONE.CENTER_X - 240,
                  top: 560,
                  width: 480,
                  height: 480,
                  borderRadius: 240,
                  border: '6px solid rgba(74,222,128,0.75)',
                  boxShadow:
                    '0 0 80px rgba(34,197,94,0.55), inset 0 0 60px rgba(34,197,94,0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background:
                    'radial-gradient(circle, rgba(22,163,74,0.32) 0%, rgba(11,10,31,0.82) 72%)',
                  transform: `scale(${stampScale})`,
                }}
              >
                <div style={{fontSize: 128, fontWeight: 900, color: '#4ade80', lineHeight: 1}}>
                  3/3
                </div>
                <div
                  style={{
                    marginTop: 10,
                    fontSize: 44,
                    fontWeight: 900,
                    color: '#ffffff',
                    letterSpacing: 3,
                  }}
                >
                  ALL READY
                </div>
                <div
                  style={{
                    marginTop: 16,
                    display: 'flex',
                    gap: 14,
                  }}
                >
                  {['阿哲', '老K', '阿澈'].map((n) => (
                    <div
                      key={n}
                      style={{
                        padding: '6px 16px',
                        borderRadius: 999,
                        backgroundColor: 'rgba(34,197,94,0.28)',
                        border: '1.5px solid #4ade80',
                        color: '#dcfce7',
                        fontSize: 22,
                        fontWeight: 700,
                      }}
                    >
                      ✓ {n}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 霓虹边框 + 燃点印章 */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              boxShadow: 'inset 0 0 90px rgba(34,197,94,0.45)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: SAFE_ZONE.TOP + 54,
              left: SAFE_ZONE.CENTER_X - SAFE_ZONE.CONTENT_MAX_WIDTH / 2,
              width: SAFE_ZONE.CONTENT_MAX_WIDTH,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              transform: `scale(${stampScale})`,
            }}
          >
            <div
              style={{
                padding: '12px 34px',
                borderRadius: 999,
                background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                color: '#ffffff',
                fontSize: 44,
                fontWeight: 900,
                letterSpacing: 2,
                boxShadow: '0 14px 40px rgba(34,197,94,0.5)',
                whiteSpace: 'nowrap',
              }}
            >
              全员就位 · 立刻开冲！
            </div>
          </div>

          {flashOpacity > 0.01 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: '#dcfce7',
                opacity: flashOpacity,
                pointerEvents: 'none',
              }}
            />
          )}
        </>
      )}
    </div>
  );
};
