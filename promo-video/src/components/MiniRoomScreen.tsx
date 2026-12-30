import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS} from '../theme';

interface MemberItem {
  name: string;
  initial: string;
  isHost?: boolean;
  isMe?: boolean;
  readyAtFrame: number;
  avatarBg: string;
}

const JOINED_MEMBERS: MemberItem[] = [
  {name: '阿哲', initial: '阿', isHost: true, isMe: true, readyAtFrame: 0, avatarBg: '#4338ca'},
  {name: '老K', initial: 'K', readyAtFrame: 12, avatarBg: '#0f766e'},
  {name: '阿澈', initial: '澈', readyAtFrame: 24, avatarBg: '#7c3aed'},
];

interface MiniRoomScreenProps {
  /** 是否显示微信「日程提醒」顶部滑入横幅 */
  showNotifyBanner: boolean;
  notifyEnterFrame: number;
  /** 是否进入 Ready 点名模式 */
  isChecking: boolean;
  /** 开始点名的局部帧（用于逐个亮绿） */
  checkStartFrame: number;
  /** 是否突出候补卡片 */
  highlightWaitlist?: boolean;
}

export const MiniRoomScreen: React.FC<MiniRoomScreenProps> = ({
  showNotifyBanner,
  notifyEnterFrame,
  isChecking,
  checkStartFrame,
  highlightWaitlist = false,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const readyMembers = JOINED_MEMBERS.map((m) => ({
    ...m,
    isReady: isChecking && frame >= checkStartFrame + m.readyAtFrame,
    readyLocal: frame - (checkStartFrame + m.readyAtFrame),
  }));

  const readyCount = readyMembers.filter((m) => m.isReady).length;
  const allReady = readyCount === JOINED_MEMBERS.length;

  const notifySpring =
    showNotifyBanner && frame >= notifyEnterFrame
      ? spring({
          frame: frame - notifyEnterFrame,
          fps,
          from: 0,
          to: 1,
          config: {damping: 14, stiffness: 210},
        })
      : 0;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: COLORS.pageBg,
        overflow: 'hidden',
        color: COLORS.textPrimary,
      }}
    >
      <div
        style={{
          padding: '10px 14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {/* 车队信息主卡 hero-card */}
        <div
          style={{
            background: 'linear-gradient(155deg, #1e1b4b 0%, #312e81 100%)',
            borderRadius: 14,
            padding: '12px 13px',
            color: '#ffffff',
            boxShadow: '0 7px 18px rgba(30,27,75,0.24)',
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6}}>
            <div style={{display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5}}>
              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: 7,
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  fontSize: 13.5,
                  fontWeight: 700,
                }}
              >
                三角洲
              </span>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: 7,
                  backgroundColor: 'rgba(129,140,248,0.28)',
                  color: '#e0e7ff',
                  fontSize: 10.5,
                  fontWeight: 600,
                }}
              >
                猛攻小分队
              </span>
              <span
                style={{
                  padding: '2.5px 8px',
                  borderRadius: 7,
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  border: '1px solid rgba(255,255,255,0.26)',
                  color: '#e0e7ff',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                房间号 5830
              </span>
            </div>
            <span
              style={{
                padding: '3px 9px',
                borderRadius: 10,
                backgroundColor: isChecking ? COLORS.readyGreen : 'rgba(224,231,255,0.22)',
                color: isChecking ? '#ffffff' : '#e0e7ff',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {isChecking ? '点名中' : '招人中'}
            </span>
          </div>

          <div style={{marginTop: 10, fontSize: 22, fontWeight: 700, letterSpacing: 0.4}}>
            今晚 21:00
          </div>

          <div
            style={{
              marginTop: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              color: 'rgba(224,231,255,0.9)',
            }}
          >
            <div>
              正式车位 <strong style={{fontSize: 15, color: '#ffffff'}}>3/3</strong>
              <span style={{color: '#fcd34d', fontWeight: 600}}> · 候补 1 人</span>
            </div>
            <div>房主：阿哲</div>
          </div>

          <div
            style={{
              marginTop: 8,
              height: 6,
              borderRadius: 4,
              backgroundColor: 'rgba(255,255,255,0.18)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 4,
                background: isChecking
                  ? 'linear-gradient(90deg, #4ade80 0%, #22c55e 100%)'
                  : 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)',
              }}
            />
          </div>

          <div
            style={{
              marginTop: 9,
              padding: '6px 10px',
              borderRadius: 7,
              backgroundColor: 'rgba(255,255,255,0.1)',
              fontSize: 12.5,
              color: '#eef2ff',
            }}
          >
            语音开麦 · 准时发车
          </div>

          <div style={{marginTop: 11, display: 'flex', gap: 8}}>
            <div
              style={{
                flex: 1.35,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#ffffff',
                color: COLORS.indigoDeep,
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              复制喊人邀请
            </div>
            <div
              style={{
                flex: 1,
                height: 36,
                borderRadius: 18,
                backgroundColor: 'rgba(255,255,255,0.18)',
                border: '1px solid rgba(255,255,255,0.35)',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              微信转发
            </div>
          </div>
        </div>

        {/* Ready 点名横幅 */}
        {isChecking && (
          <div
            style={{
              background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
              border: `1.5px solid ${COLORS.readyGreenBright}`,
              borderRadius: 12,
              padding: '8px 13px',
              boxShadow: allReady ? '0 0 18px rgba(34,197,94,0.32)' : 'none',
            }}
          >
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
              <div style={{fontSize: 14, fontWeight: 700, color: '#15803d'}}>
                Ready 点名进行中
              </div>
              <div style={{fontSize: 12.5, fontWeight: 800, color: '#166534'}}>
                {readyCount}/3 已就位
              </div>
            </div>
            <div style={{marginTop: 2, fontSize: 11.5, color: '#166534'}}>
              {allReady ? '全员已 Ready！可以上号开黑了' : '正在等待队友点击确认就位...'}
            </div>
          </div>
        )}

        {/* 正式车位 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: '10px 13px',
            boxShadow: '0 4px 14px rgba(30,27,75,0.06)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 7,
            }}
          >
            <div style={{fontSize: 14, fontWeight: 700, color: COLORS.indigoDeep}}>正式车位</div>
            <div style={{fontSize: 12, fontWeight: 600, color: '#6b7280'}}>3/3</div>
          </div>
          <div style={{display: 'flex', flexDirection: 'column', gap: 7}}>
            {readyMembers.map((m) => {
              const badgeScale =
                m.isReady && m.readyLocal >= 0 && m.readyLocal < 12
                  ? spring({
                      frame: m.readyLocal,
                      fps,
                      from: 0.72,
                      to: 1,
                      config: {damping: 10, stiffness: 320},
                    })
                  : 1;
              return (
                <div
                  key={m.name}
                  style={{display: 'flex', alignItems: 'center', gap: 10}}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      background: `linear-gradient(135deg, ${m.avatarBg} 0%, ${COLORS.indigoMain} 100%)`,
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 13.5,
                      fontWeight: 700,
                      flexShrink: 0,
                      boxShadow: m.isReady ? '0 0 0 2px #22c55e' : 'none',
                    }}
                  >
                    {m.initial}
                  </div>
                  <div style={{flex: 1, display: 'flex', alignItems: 'center', gap: 5}}>
                    <span style={{fontSize: 13.5, fontWeight: 600, color: '#111827'}}>{m.name}</span>
                    {m.isHost && (
                      <span
                        style={{
                          padding: '1px 5px',
                          borderRadius: 4,
                          backgroundColor: '#fef3c7',
                          color: '#b45309',
                          fontSize: 10,
                          fontWeight: 600,
                        }}
                      >
                        房主
                      </span>
                    )}
                    {m.isMe && (
                      <span
                        style={{
                          padding: '1px 5px',
                          borderRadius: 4,
                          backgroundColor: '#eef2ff',
                          color: '#4338ca',
                          fontSize: 10,
                          fontWeight: 600,
                        }}
                      >
                        我
                      </span>
                    )}
                  </div>
                  {isChecking && (
                    <div
                      style={{
                        padding: '3px 9px',
                        borderRadius: 9,
                        backgroundColor: m.isReady ? '#dcfce7' : '#fef3c7',
                        color: m.isReady ? '#15803d' : '#b45309',
                        border: m.isReady ? '1px solid #86efac' : '1px solid transparent',
                        fontSize: 11,
                        fontWeight: 700,
                        transform: `scale(${badgeScale})`,
                      }}
                    >
                      {m.isReady ? '✓ 已 Ready' : '待确认'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 候补队列 */}
        <div
          style={{
            backgroundColor: highlightWaitlist ? '#fffbeb' : '#ffffff',
            borderRadius: 12,
            padding: '10px 13px',
            border: highlightWaitlist ? '1.5px solid #fbbf24' : '1.5px solid transparent',
            boxShadow: highlightWaitlist
              ? '0 6px 18px rgba(245,158,11,0.22)'
              : '0 4px 14px rgba(30,27,75,0.06)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 6,
            }}
          >
            <div style={{fontSize: 14, fontWeight: 700, color: COLORS.indigoDeep}}>候补队列</div>
            <div style={{fontSize: 11.5, fontWeight: 600, color: '#b45309'}}>1 人排队中</div>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 9}}>
            <div
              style={{
                width: 22,
                textAlign: 'center',
                fontSize: 12.5,
                fontWeight: 800,
                color: '#b45309',
              }}
            >
              #1
            </div>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              宇
            </div>
            <div>
              <div style={{fontSize: 13.5, fontWeight: 600, color: '#111827'}}>小宇</div>
              <div style={{fontSize: 10.5, color: '#6b7280'}}>有人下车自动顺位补上</div>
            </div>
          </div>
        </div>

        {/* 房主管理 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: '10px 13px',
            boxShadow: '0 4px 14px rgba(30,27,75,0.06)',
          }}
        >
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              color: COLORS.indigoDeep,
              marginBottom: 7,
            }}
          >
            房主管理
          </div>
          <div
            style={{
              height: 38,
              borderRadius: 19,
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
              color: '#ffffff',
              fontSize: 13.5,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 5px 14px rgba(34,197,94,0.32)',
            }}
          >
            {isChecking ? '重新发起 Ready 点名' : '发起 Ready 点名'}
          </div>
        </div>
      </div>

      {/* 仿真微信服务通知 · 日程提醒横幅（对齐 sendReminders/index.js 文案） */}
      {showNotifyBanner && notifySpring > 0.01 && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 10,
            right: 10,
            zIndex: 90,
            transform: `translateY(${interpolate(notifySpring, [0, 1], [-110, 0])}px)`,
            opacity: interpolate(notifySpring, [0, 0.3, 1], [0, 1, 1], {
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 15,
              padding: '10px 12px',
              border: '1.5px solid #86efac',
              boxShadow: '0 14px 34px rgba(15, 23, 42, 0.34)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 9,
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: '#07c160',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              ✓
            </div>
            <div style={{flex: 1, minWidth: 0}}>
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                <span style={{fontSize: 11, fontWeight: 700, color: '#07c160'}}>
                  微信 · 服务通知 · 日程提醒
                </span>
                <span style={{fontSize: 10, color: '#9ca3af'}}>刚刚</span>
              </div>
              <div style={{marginTop: 2, fontSize: 13, fontWeight: 800, color: '#111827'}}>
                三角洲 · 猛攻小分队
              </div>
              <div style={{marginTop: 1, fontSize: 11.5, color: '#4b5563'}}>
                10分钟后开黑，快上号Ready
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
