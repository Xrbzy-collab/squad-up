import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS} from '../theme';

export interface DemoRoom {
  id: string;
  gameName: string;
  status: 'open' | 'checking';
  isHost: boolean;
  squadId: string;
  squadName: string;
  roomCode: string;
  myState: string;
  myStateClass: 'joined' | 'waitlist' | 'maybe';
  timeLabel: string;
  joined: number;
  max: number;
  waitlist: number;
  note: string;
  hostName: string;
}

export const DEMO_ROOMS: DemoRoom[] = [
  {
    id: 'r1',
    gameName: '三角洲',
    status: 'open',
    isHost: true,
    squadId: 'sq-menggong',
    squadName: '猛攻小分队',
    roomCode: '5830',
    myState: '已上车',
    myStateClass: 'joined',
    timeLabel: '今晚 21:00',
    joined: 2,
    max: 3,
    waitlist: 0,
    note: '语音开麦 · 准时发车',
    hostName: '阿哲',
  },
  {
    id: 'r2',
    gameName: 'LOL',
    status: 'checking',
    isHost: false,
    squadId: 'sq-menggong',
    squadName: '猛攻小分队',
    roomCode: '4128',
    myState: '已 Ready',
    myStateClass: 'joined',
    timeLabel: '马上开',
    joined: 5,
    max: 5,
    waitlist: 1,
    note: '娱乐别压力 · 语音开麦',
    hostName: '老K',
  },
  {
    id: 'r3',
    gameName: '瓦',
    status: 'open',
    isHost: false,
    squadId: 'sq-midnight',
    squadName: '深夜车队',
    roomCode: '7904',
    myState: '待定',
    myStateClass: 'maybe',
    timeLabel: '今晚 22:00',
    joined: 3,
    max: 5,
    waitlist: 0,
    note: '新手友好 · 休闲摸鱼',
    hostName: '阿澈',
  },
];

interface MiniIndexScreenProps {
  /** 'all' | 'sq-menggong' | 'sq-midnight' */
  selectedSquadId: string;
  /** 切换动画开始帧（相对于当前 Scene） */
  switchFrame?: number;
  /** 是否显示剪贴板悬浮轻提示条 */
  showClipboardBanner?: boolean;
  /** 浮条弹簧弹出帧 */
  bannerEnterFrame?: number;
  /** 点击「进房」按钮的高亮帧 */
  bannerTapFrame?: number;
  /** 压暗上方内容以突出底部特写 */
  dimUpperRatio?: number;
}

export const MiniIndexScreen: React.FC<MiniIndexScreenProps> = ({
  selectedSquadId,
  switchFrame = 0,
  showClipboardBanner = false,
  bannerEnterFrame = 0,
  bannerTapFrame = 9999,
  dimUpperRatio = 0,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const displayedRooms = selectedSquadId
    ? DEMO_ROOMS.filter((r) => r.squadId === selectedSquadId)
    : DEMO_ROOMS;

  const listProgress =
    switchFrame > 0 && frame >= switchFrame
      ? spring({
          frame: frame - switchFrame,
          fps,
          from: 0,
          to: 1,
          config: {damping: 16, stiffness: 260},
        })
      : 1;

  const listTranslateY = (1 - listProgress) * 14;
  const listOpacity = 0.25 + listProgress * 0.75;

  const bannerSpring =
    showClipboardBanner && frame >= bannerEnterFrame
      ? spring({
          frame: frame - bannerEnterFrame,
          fps,
          from: 0,
          to: 1,
          config: {damping: 13, stiffness: 220},
        })
      : 0;

  const ctaPressed = frame >= bannerTapFrame && frame < bannerTapFrame + 8;

  const stateBadgeStyle = (cls: DemoRoom['myStateClass']): React.CSSProperties => {
    if (cls === 'joined') return {backgroundColor: '#dcfce7', color: '#15803d'};
    if (cls === 'waitlist') return {backgroundColor: '#fef3c7', color: '#b45309'};
    return {backgroundColor: '#e0f2fe', color: '#0369a1'};
  };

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
      {/* 顶部名片区 hero */}
      <div
        style={{
          background: 'linear-gradient(160deg, #1e1b4b 0%, #312e81 100%)',
          padding: '14px 16px 12px',
          color: '#ffffff',
          borderBottomLeftRadius: 18,
          borderBottomRightRadius: 18,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              border: '1.5px solid rgba(255,255,255,0.35)',
              backgroundColor: '#4338ca',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              fontWeight: 700,
              color: '#ffffff',
              flexShrink: 0,
            }}
          >
            阿
          </div>
          <div style={{minWidth: 0}}>
            <div style={{fontSize: 16, fontWeight: 700, lineHeight: 1.25}}>阿哲</div>
            <div style={{fontSize: 11, color: 'rgba(224,231,255,0.8)', marginTop: 1}}>
              点击修改头像和称呼
            </div>
          </div>
        </div>

        {/* 进行中 / 历史局 tabs */}
        <div
          style={{
            marginTop: 14,
            display: 'flex',
            backgroundColor: 'rgba(255,255,255,0.12)',
            borderRadius: 10,
            padding: 3,
          }}
        >
          <div
            style={{
              flex: 1,
              height: 34,
              borderRadius: 8,
              backgroundColor: '#ffffff',
              color: COLORS.indigoDeep,
              fontWeight: 700,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            进行中 ({displayedRooms.length})
          </div>
          <div
            style={{
              flex: 1,
              height: 34,
              borderRadius: 8,
              color: 'rgba(224,231,255,0.85)',
              fontWeight: 500,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            历史局 (4)
          </div>
        </div>
      </div>

      {/* 固定开黑小队栏 */}
      <div style={{padding: '10px 14px 0'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden'}}>
          {[
            {id: '', label: '全部'},
            {id: 'sq-menggong', label: '猛攻小分队'},
            {id: 'sq-midnight', label: '深夜车队'},
          ].map((sq) => {
            const active = selectedSquadId === sq.id;
            return (
              <div
                key={sq.id || 'all'}
                style={{
                  height: 30,
                  padding: '0 12px',
                  borderRadius: 15,
                  backgroundColor: active ? COLORS.indigoDeep : '#ffffff',
                  border: `1.5px solid ${active ? COLORS.indigoDeep : '#e5e7eb'}`,
                  color: active ? '#ffffff' : '#374151',
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxShadow: active ? '0 4px 10px rgba(30,27,75,0.22)' : 'none',
                }}
              >
                {sq.label}
              </div>
            );
          })}
          <div
            style={{
              height: 30,
              padding: '0 10px',
              borderRadius: 15,
              backgroundColor: COLORS.indigoSoft,
              border: `1.5px solid ${COLORS.indigoBorder}`,
              color: COLORS.indigoMid,
              fontSize: 11.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            + 管理小队
          </div>
        </div>
      </div>

      {/* 4 位房间号进房栏 */}
      <div style={{padding: '8px 14px 0'}}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '7px 8px 7px 12px',
            backgroundColor: '#ffffff',
            borderRadius: 12,
            boxShadow: '0 4px 14px rgba(30,27,75,0.06)',
          }}
        >
          <div style={{flex: 1, fontSize: 12.5, color: '#9ca3af', whiteSpace: 'nowrap'}}>
            输入 4 位房间号上车（如 8392）
          </div>
          <div
            style={{
              height: 32,
              padding: '0 15px',
              borderRadius: 16,
              backgroundColor: COLORS.indigoDeep,
              color: '#ffffff',
              fontSize: 12.5,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            进房
          </div>
        </div>
      </div>

      {/* 车队列表 */}
      <div
        style={{
          padding: '10px 14px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 11,
          transform: `translateY(${listTranslateY}px)`,
          opacity: listOpacity,
        }}
      >
        {displayedRooms.map((r) => {
          const isChecking = r.status === 'checking';
          const isFull = r.joined >= r.max;
          const pct = Math.min(100, Math.round((r.joined / Math.max(1, r.max)) * 100));
          return (
            <div
              key={r.id}
              style={{
                background: isChecking
                  ? 'linear-gradient(180deg, #f0fdf4 0%, #ffffff 36%)'
                  : '#ffffff',
                borderRadius: 12,
                padding: '13px 14px',
                border: isChecking ? '1.5px solid #86efac' : '1.5px solid transparent',
                boxShadow: '0 4px 14px rgba(30,27,75,0.06)',
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6}}>
                <div style={{display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5}}>
                  <span
                    style={{
                      padding: '2.5px 9px',
                      borderRadius: 6,
                      backgroundColor: COLORS.indigoDeep,
                      color: '#ffffff',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {r.gameName}
                  </span>
                  <span
                    style={{
                      padding: '2px 7px',
                      borderRadius: 5,
                      backgroundColor: isChecking ? '#dcfce7' : '#eef2ff',
                      color: isChecking ? '#15803d' : '#4338ca',
                      fontSize: 10.5,
                      fontWeight: 600,
                    }}
                  >
                    {isChecking ? '点名中' : '招人中'}
                  </span>
                  {r.isHost && (
                    <span
                      style={{
                        padding: '2px 6px',
                        borderRadius: 5,
                        backgroundColor: '#fef3c7',
                        color: '#b45309',
                        fontSize: 10,
                        fontWeight: 600,
                      }}
                    >
                      我发起
                    </span>
                  )}
                  <span
                    style={{
                      padding: '2px 6px',
                      borderRadius: 5,
                      backgroundColor: '#e0e7ff',
                      color: '#3730a3',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  >
                    {r.squadName}
                  </span>
                  <span
                    style={{
                      padding: '2px 6px',
                      borderRadius: 5,
                      backgroundColor: '#f3f4f6',
                      color: '#4b5563',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  >
                    #{r.roomCode}
                  </span>
                </div>
                <span
                  style={{
                    ...stateBadgeStyle(r.myStateClass),
                    padding: '2px 8px',
                    borderRadius: 10,
                    fontSize: 10.5,
                    fontWeight: 600,
                    flexShrink: 0,
                  }}
                >
                  {r.myState}
                </span>
              </div>

              <div
                style={{
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{fontSize: 18, fontWeight: 700, color: '#111827'}}>{r.timeLabel}</div>
                <div style={{display: 'flex', alignItems: 'baseline', gap: 3}}>
                  <span
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: isFull ? '#d97706' : COLORS.indigoMain,
                    }}
                  >
                    {r.joined}/{r.max}
                  </span>
                  {r.waitlist > 0 && (
                    <span style={{fontSize: 11.5, fontWeight: 600, color: '#b45309'}}>
                      · 候补 {r.waitlist}
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  marginTop: 7,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: '#eef2ff',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    borderRadius: 3,
                    background: isChecking
                      ? 'linear-gradient(90deg, #22c55e 0%, #16a34a 100%)'
                      : isFull
                        ? 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)'
                        : 'linear-gradient(90deg, #4f46e5 0%, #312e81 100%)',
                  }}
                />
              </div>

              <div style={{marginTop: 8, fontSize: 12.5, color: '#4b5563'}}>{r.note}</div>

              <div
                style={{
                  marginTop: 9,
                  paddingTop: 8,
                  borderTop: '1px solid #f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{fontSize: 12, color: '#6b7280'}}>房主：{r.hostName}</span>
                <span style={{fontSize: 12, fontWeight: 600, color: COLORS.indigoMain}}>
                  进入房间 →
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 局部特写时压暗上方非重点区域 */}
      {dimUpperRatio > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: `rgba(11, 10, 31, ${dimUpperRatio})`,
            pointerEvents: 'none',
            zIndex: 40,
          }}
        />
      )}

      {/* 底部悬浮剪贴板识别轻提示条（严格对齐 index.vue .invite-float-wrap） */}
      {showClipboardBanner && bannerSpring > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            bottom: 72,
            zIndex: 80,
            transform: `translateY(${(1 - bannerSpring) * 28}px) scale(${0.94 + bannerSpring * 0.06})`,
            opacity: interpolate(bannerSpring, [0, 0.35, 1], [0, 1, 1], {
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '10px 8px 10px 12px',
              borderRadius: 14,
              background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 65%)',
              border: '2px solid #86efac',
              boxShadow:
                '0 10px 28px rgba(22, 163, 74, 0.28), 0 0 0 2px rgba(74,222,128,0.22)',
            }}
          >
            <div style={{flex: 1, minWidth: 0}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 5}}>
                <span
                  style={{
                    padding: '1.5px 6px',
                    borderRadius: 5,
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                    fontSize: 10,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  开黑房间
                </span>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: COLORS.indigoDeep,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  【三角洲】今晚 21:00
                </span>
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontSize: 11,
                  color: '#4b5563',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                房间号 5830 · 2/3 · 语音开麦 · 准时发车
              </div>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0}}>
              <div
                style={{
                  height: 30,
                  padding: '0 13px',
                  borderRadius: 15,
                  backgroundColor: ctaPressed ? '#15803d' : COLORS.readyGreenDark,
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: ctaPressed ? 'scale(0.92)' : 'scale(1)',
                  boxShadow: ctaPressed
                    ? '0 0 0 5px rgba(74,222,128,0.45)'
                    : '0 4px 10px rgba(22,163,74,0.3)',
                }}
              >
                进房
              </div>
              <div
                style={{
                  width: 22,
                  height: 22,
                  textAlign: 'center',
                  lineHeight: '20px',
                  fontSize: 17,
                  color: '#9ca3af',
                }}
              >
                ×
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 底部固定发起按钮 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: '10px 16px 16px',
          background: 'linear-gradient(180deg, rgba(244,246,251,0) 0%, #f4f6fb 30%)',
          zIndex: 55,
        }}
      >
        <div
          style={{
            height: 44,
            borderRadius: 22,
            background: 'linear-gradient(135deg, #312e81 0%, #1e1b4b 100%)',
            color: '#ffffff',
            fontSize: 15,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 5px 14px rgba(30,27,75,0.24)',
          }}
        >
          + 发起约局
        </div>
      </div>
    </div>
  );
};
