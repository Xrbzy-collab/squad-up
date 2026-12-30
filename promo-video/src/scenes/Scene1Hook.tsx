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
import {COLORS, FONT_FAMILY, SAFE_ZONE} from '../theme';
import {Backdrop} from '../components/Backdrop';

interface Scene1HookProps {
  durationInFrames: number;
}

const CHAT_SPAM = [
  {sender: '阿豪', text: '今晚三角洲打不打？', y: 690, side: 'left', at: 0.03, color: '#3b82f6'},
  {sender: '老K', text: '几个人了啊？？', y: 800, side: 'right', at: 0.1, color: '#0f766e'},
  {sender: '小宇', text: '三缺一速来！人呢？', y: 910, side: 'left', at: 0.18, color: '#7c3aed'},
  {sender: '阿澈', text: '等等我洗个澡十分钟', y: 1020, side: 'left', at: 0.27, color: '#d97706'},
  {sender: '大伟', text: '满没满啊？我还能上吗', y: 1130, side: 'right', at: 0.35, color: '#dc2626'},
  {sender: '阿豪', text: '@所有人 到底谁来！！', y: 1240, side: 'left', at: 0.43, color: '#3b82f6'},
];

export const Scene1Hook: React.FC<Scene1HookProps> = ({durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const cutFrame = Math.round(durationInFrames * 0.56);
  const isLogoPhase = frame >= cutFrame;
  const hookClip = CLIPS_MANIFEST.hook;

  // 前半：群聊痛点压屏大字
  const painScale = spring({
    frame,
    fps,
    from: 1.24,
    to: 1,
    config: {damping: 12, stiffness: 260},
  });
  const shakeX =
    frame > Math.round(durationInFrames * 0.32) && !isLogoPhase
      ? Math.sin(frame * 1.9) * 3.5
      : 0;

  // 后半：Logo 卡点硬切
  const logoLocal = Math.max(0, frame - cutFrame);
  const logoPop = spring({
    frame: logoLocal,
    fps,
    from: 0.62,
    to: 1,
    config: {damping: 11, stiffness: 240},
  });
  const flashOpacity = isLogoPhase
    ? interpolate(logoLocal, [0, 3, 10], [0.85, 0.3, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;
  const ringRotate = logoLocal * 3.2;

  return (
    <div style={{position: 'relative', width: '100%', height: '100%', fontFamily: FONT_FAMILY, overflow: 'hidden'}}>
      {/* 音效：硬切风声 + 亮绿确认和弦 */}
      <Sequence from={Math.max(0, cutFrame - 3)} layout="none">
        <Audio src={staticFile('sfx/whoosh.wav')} volume={0.22} />
      </Sequence>
      <Sequence from={cutFrame} layout="none">
        <Audio src={staticFile('sfx/ready.wav')} volume={0.2} />
      </Sequence>

      {!isLogoPhase ? (
        <>
          {hookClip.available && hookClip.src ? (
            <>
              <OffthreadVideo
                src={staticFile(hookClip.src)}
                volume={0.32}
                style={{width: '100%', height: '100%', objectFit: 'cover'}}
              />
              {/* 深靛蓝压暗暗角保证文字极高对比 */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg, rgba(11,10,31,0.72) 0%, rgba(11,10,31,0.34) 48%, rgba(11,10,31,0.82) 100%)',
                }}
              />
            </>
          ) : (
            <>
              <Backdrop accent="indigo" />
              {/* 高质感兜底：微信群刷屏消息瀑布流 + 抖动 99+ 角标 */}
              <div
                style={{
                  position: 'absolute',
                  left: SAFE_ZONE.CENTER_X - 380,
                  top: 560,
                  width: 760,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '18px 26px',
                  borderRadius: 24,
                  backgroundColor: 'rgba(17, 24, 39, 0.82)',
                  border: '1.5px solid rgba(148,163,184,0.22)',
                  boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
                  transform: `translateX(${shakeX}px)`,
                }}
              >
                <div style={{fontSize: 30, fontWeight: 700, color: '#e2e8f0'}}>
                  今晚开黑群 (12)
                </div>
                <div
                  style={{
                    padding: '6px 18px',
                    borderRadius: 999,
                    backgroundColor: '#ef4444',
                    color: '#ffffff',
                    fontSize: 26,
                    fontWeight: 900,
                    boxShadow: '0 0 20px rgba(239,68,68,0.65)',
                  }}
                >
                  99+
                </div>
              </div>

              {CHAT_SPAM.map((msg) => {
                const start = Math.round(durationInFrames * msg.at);
                if (frame < start) return null;
                const p = spring({
                  frame: frame - start,
                  fps,
                  from: 0,
                  to: 1,
                  config: {damping: 13, stiffness: 280},
                });
                const isRight = msg.side === 'right';
                return (
                  <div
                    key={msg.text}
                    style={{
                      position: 'absolute',
                      top: msg.y,
                      left: isRight ? undefined : SAFE_ZONE.CENTER_X - 380,
                      right: isRight ? 1080 - (SAFE_ZONE.CENTER_X + 380) : undefined,
                      display: 'flex',
                      flexDirection: isRight ? 'row-reverse' : 'row',
                      alignItems: 'center',
                      gap: 14,
                      transform: `translateY(${(1 - p) * 26}px) scale(${0.86 + p * 0.14})`,
                      opacity: interpolate(p, [0, 0.4, 1], [0, 1, 1], {
                        extrapolateRight: 'clamp',
                      }),
                    }}
                  >
                    <div
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: 16,
                        backgroundColor: msg.color,
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 26,
                        fontWeight: 800,
                        flexShrink: 0,
                      }}
                    >
                      {msg.sender.slice(0, 1)}
                    </div>
                    <div
                      style={{
                        padding: '16px 26px',
                        borderRadius: 20,
                        backgroundColor: isRight ? '#95ec69' : '#ffffff',
                        color: '#111827',
                        fontSize: 32,
                        fontWeight: 700,
                        boxShadow: '0 10px 26px rgba(0,0,0,0.34)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}

              {/* 痛点轻 SFX */}
              <Sequence from={Math.round(durationInFrames * 0.03)} layout="none">
                <Audio src={staticFile('sfx/pop.wav')} volume={0.14} />
              </Sequence>
              <Sequence from={Math.round(durationInFrames * 0.18)} layout="none">
                <Audio src={staticFile('sfx/pop.wav')} volume={0.14} />
              </Sequence>
              <Sequence from={Math.round(durationInFrames * 0.35)} layout="none">
                <Audio src={staticFile('sfx/pop.wav')} volume={0.14} />
              </Sequence>
            </>
          )}

          {/* 痛点压屏大字（安全区居中 x = 515） */}
          <div
            style={{
              position: 'absolute',
              top: SAFE_ZONE.TOP + 52,
              left: SAFE_ZONE.CENTER_X - SAFE_ZONE.CONTENT_MAX_WIDTH / 2,
              width: SAFE_ZONE.CONTENT_MAX_WIDTH,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              transform: `scale(${painScale}) translateX(${shakeX}px)`,
            }}
          >
            <div
              style={{
                padding: '8px 24px',
                borderRadius: 999,
                backgroundColor: 'rgba(239, 68, 68, 0.25)',
                border: '1.5px solid rgba(248, 113, 113, 0.65)',
                color: '#fecaca',
                fontSize: 28,
                fontWeight: 800,
                letterSpacing: 2,
              }}
            >
              别再 99+ 爬楼了
            </div>
            <div
              style={{
                fontSize: 82,
                fontWeight: 900,
                color: '#ffffff',
                lineHeight: 1.12,
                textAlign: 'center',
                textShadow: '0 10px 34px rgba(0,0,0,0.75)',
              }}
            >
              开黑凑人
              <br />
              还在<span style={{color: '#fbbf24'}}>群里刷屏</span>？
            </div>
          </div>
        </>
      ) : (
        /* 后半段：节拍卡点切换发光 Ready 了吗 Logo */
        <>
          <Backdrop accent="green" />
          <div
            style={{
              position: 'absolute',
              left: SAFE_ZONE.CENTER_X - 420,
              top: 390,
              width: 840,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 30,
              transform: `scale(${logoPop})`,
            }}
          >
            {/* 发光能量环 + Logo */}
            <div
              style={{
                position: 'relative',
                width: 340,
                height: 340,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: -26,
                  borderRadius: 999,
                  background:
                    'radial-gradient(circle, rgba(34,197,94,0.42) 0%, rgba(79,70,229,0.22) 48%, rgba(0,0,0,0) 74%)',
                  filter: 'blur(26px)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: -12,
                  borderRadius: 999,
                  border: '3px dashed rgba(74,222,128,0.62)',
                  transform: `rotate(${ringRotate}deg)`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: -28,
                  borderRadius: 999,
                  border: '2px solid rgba(129,140,248,0.4)',
                }}
              />
              <Img
                src={staticFile('logo.png')}
                style={{
                  width: 268,
                  height: 268,
                  borderRadius: 64,
                  boxShadow:
                    '0 24px 64px rgba(0,0,0,0.62), 0 0 42px rgba(34,197,94,0.38)',
                  border: '3px solid rgba(255,255,255,0.25)',
                }}
              />
            </div>

            <div style={{textAlign: 'center'}}>
              <div
                style={{
                  fontSize: 96,
                  fontWeight: 900,
                  color: '#ffffff',
                  letterSpacing: 2,
                  lineHeight: 1.08,
                  textShadow: '0 8px 34px rgba(34,197,94,0.32)',
                }}
              >
                Ready 了吗
              </div>
              <div
                style={{
                  marginTop: 22,
                  display: 'inline-flex',
                  padding: '12px 32px',
                  borderRadius: 999,
                  background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                  color: '#ffffff',
                  fontSize: 36,
                  fontWeight: 800,
                  letterSpacing: 1.4,
                  boxShadow: '0 12px 34px rgba(34,197,94,0.42)',
                }}
              >
                3 秒发车 · 全员准时上线
              </div>
            </div>
          </div>

          {/* 闪白切镜瞬爆 */}
          {flashOpacity > 0.01 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'radial-gradient(circle at 50% 45%, #bbf7d0 0%, #ffffff 42%, rgba(255,255,255,0) 100%)',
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
