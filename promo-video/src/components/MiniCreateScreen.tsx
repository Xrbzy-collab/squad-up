import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  COLORS,
  EXTRA_GAME_CATALOG,
  PRESET_GAMES,
  QUICK_PLAYER_COUNTS,
  REMIND_BEFORE_OPTIONS,
  ROOM_NOTE_PRESETS,
} from '../theme';

interface MiniCreateScreenProps {
  /** 是否已在列表中加入 CS2 */
  cs2Added: boolean;
  /** 当前选中游戏名 */
  selectedGameName: string;
  /** 是否打开 18 项添加新游戏弹窗 */
  catalogModalVisible: boolean;
  catalogEnterFrame?: number;
  /** 弹窗内当前高亮扫过的游戏名 */
  catalogHighlightName?: string;
  /** 弹窗内当前已选中的游戏名 */
  catalogSelectedName?: string;
  /** 是否展开自定义人数步进器 */
  customCountMode: boolean;
  /** 当前人数上限 */
  maxPlayers: number;
  /** 是否已点击「设为我的默认」 */
  isDefaultSaved: boolean;
  /** 是否显示轻 Toast */
  toastText?: string;
  /** 已选中的预设车队标签 */
  selectedTags: string[];
  /** 页面滚动偏移（逻辑像素） */
  scrollY: number;
}

export const MiniCreateScreen: React.FC<MiniCreateScreenProps> = ({
  cs2Added,
  selectedGameName,
  catalogModalVisible,
  catalogEnterFrame = 0,
  catalogHighlightName = '',
  catalogSelectedName = 'CS2',
  customCountMode,
  maxPlayers,
  isDefaultSaved,
  toastText = '',
  selectedTags,
  scrollY,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const games = cs2Added
    ? [...PRESET_GAMES, {name: 'CS2', defaultSize: 5}]
    : [...PRESET_GAMES];

  const modalProgress =
    catalogModalVisible
      ? spring({
          frame: Math.max(0, frame - catalogEnterFrame),
          fps,
          from: 0,
          to: 1,
          config: {damping: 15, stiffness: 240},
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
      {/* 可滚动表单区（严格无自由输入框） */}
      <div
        style={{
          padding: '12px 14px 90px',
          display: 'flex',
          flexDirection: 'column',
          gap: 11,
          transform: `translateY(${-scrollY}px)`,
        }}
      >
        {/* 1. 玩什么 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 14,
            boxShadow: '0 4px 14px rgba(30,27,75,0.06)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10,
            }}
          >
            <div style={{fontSize: 15, fontWeight: 700, color: COLORS.indigoDeep}}>玩什么</div>
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: COLORS.indigoMid,
                padding: '3px 8px',
                borderRadius: 8,
                backgroundColor: COLORS.indigoSoft,
              }}
            >
              + 添加游戏
            </div>
          </div>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}}>
            {games.map((g) => {
              const active = selectedGameName === g.name;
              const isDef = isDefaultSaved && g.name === 'CS2';
              return (
                <div
                  key={g.name}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '8px 12px',
                    borderRadius: 9,
                    backgroundColor: active ? COLORS.indigoDeep : COLORS.pageBg,
                    border: `1.5px solid ${active ? COLORS.indigoDeep : '#e5e7eb'}`,
                    color: active ? '#ffffff' : '#1f2937',
                  }}
                >
                  <span style={{fontSize: 14, fontWeight: 600}}>{g.name}</span>
                  <span style={{fontSize: 11, opacity: 0.72}}>{g.defaultSize}人</span>
                  {isDef && (
                    <span
                      style={{
                        padding: '1px 5px',
                        borderRadius: 4,
                        backgroundColor: active
                          ? 'rgba(74,222,128,0.28)'
                          : 'rgba(34,197,94,0.18)',
                        color: active ? '#bbf7d0' : '#15803d',
                        fontSize: 9.5,
                        fontWeight: 700,
                      }}
                    >
                      默认
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. 几点开 + 微信提醒 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 14,
            boxShadow: '0 4px 14px rgba(30,27,75,0.06)',
          }}
        >
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: COLORS.indigoDeep,
              marginBottom: 10,
            }}
          >
            几点开
          </div>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: 7}}>
            {['马上开', '今晚 20:00', '今晚 21:00', '今晚 22:00', '自定义'].map((label) => {
              const active = label === '今晚 21:00';
              return (
                <div
                  key={label}
                  style={{
                    padding: '7px 11px',
                    borderRadius: 9,
                    backgroundColor: active ? COLORS.indigoSoft : COLORS.pageBg,
                    border: `1.5px solid ${active ? COLORS.indigoMid : '#e5e7eb'}`,
                    color: active ? COLORS.indigoMain : '#374151',
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  {label}
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 11,
              paddingTop: 9,
              borderTop: '1px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 6,
            }}
          >
            <div style={{fontSize: 12, fontWeight: 600, color: '#4b5563'}}>
              开黑前微信提醒
              <span style={{fontSize: 11, color: '#15803d', fontWeight: 600}}>（提前10分）</span>
            </div>
            <div style={{display: 'flex', gap: 4}}>
              {REMIND_BEFORE_OPTIONS.map((m) => {
                const active = m === 10;
                return (
                  <div
                    key={m}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 7,
                      backgroundColor: active ? '#dcfce7' : COLORS.pageBg,
                      border: `1px solid ${active ? '#22c55e' : '#e5e7eb'}`,
                      color: active ? '#15803d' : '#4b5563',
                      fontSize: 10.5,
                      fontWeight: 600,
                    }}
                  >
                    {m}分
                  </div>
                );
              })}
              <div
                style={{
                  padding: '3px 7px',
                  borderRadius: 7,
                  backgroundColor: COLORS.pageBg,
                  border: '1px solid #e5e7eb',
                  color: '#4b5563',
                  fontSize: 10.5,
                  fontWeight: 600,
                }}
              >
                关
              </div>
            </div>
          </div>
        </div>

        {/* 3. 几人车 + 自定义 2~20 人 + 设为我的默认 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 14,
            boxShadow: '0 4px 14px rgba(30,27,75,0.06)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10,
            }}
          >
            <div style={{fontSize: 15, fontWeight: 700, color: COLORS.indigoDeep}}>几人车</div>
            <div
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                padding: '3px 9px',
                borderRadius: 8,
                backgroundColor: isDefaultSaved ? '#dcfce7' : COLORS.indigoSoft,
                color: isDefaultSaved ? '#15803d' : COLORS.indigoMid,
                border: isDefaultSaved ? '1px solid #86efac' : '1px solid transparent',
              }}
            >
              {isDefaultSaved ? '当前默认 ✓' : '设为我的默认'}
            </div>
          </div>
          <div style={{display: 'flex', gap: 7}}>
            {QUICK_PLAYER_COUNTS.map((cnt) => {
              const active = !customCountMode && maxPlayers === cnt;
              return (
                <div
                  key={cnt}
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 9,
                    backgroundColor: active ? COLORS.indigoDeep : COLORS.pageBg,
                    border: `1.5px solid ${active ? COLORS.indigoDeep : '#e5e7eb'}`,
                    color: active ? '#ffffff' : '#374151',
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'center',
                    paddingTop: 12,
                    boxSizing: 'border-box',
                  }}
                >
                  <span style={{fontSize: 18, fontWeight: 700, lineHeight: 1}}>{cnt}</span>
                  <span style={{marginLeft: 2, fontSize: 11, opacity: 0.8}}>人</span>
                </div>
              );
            })}
            <div
              style={{
                flex: 1.15,
                height: 44,
                borderRadius: 9,
                backgroundColor: customCountMode ? COLORS.indigoDeep : COLORS.pageBg,
                border: `1.5px solid ${customCountMode ? COLORS.indigoDeep : '#e5e7eb'}`,
                color: customCountMode ? '#ffffff' : '#374151',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12.5,
                fontWeight: 600,
                boxSizing: 'border-box',
              }}
            >
              自定义
            </div>
          </div>

          {customCountMode && (
            <div
              style={{
                marginTop: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: COLORS.pageBg,
                  border: '1.5px solid #e5e7eb',
                  borderRadius: 8,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 32,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18,
                    fontWeight: 600,
                    color: COLORS.indigoDeep,
                  }}
                >
                  −
                </div>
                <div
                  style={{
                    width: 44,
                    height: 32,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#ffffff',
                    borderLeft: '1.5px solid #e5e7eb',
                    borderRight: '1.5px solid #e5e7eb',
                    fontSize: 15,
                    fontWeight: 700,
                    color: COLORS.indigoDeep,
                  }}
                >
                  {maxPlayers}
                </div>
                <div
                  style={{
                    width: 34,
                    height: 32,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18,
                    fontWeight: 600,
                    color: COLORS.indigoDeep,
                  }}
                >
                  +
                </div>
              </div>
              <div style={{fontSize: 11, color: '#6b7280'}}>支持 2~20 人（内战 / 联机）</div>
            </div>
          )}
        </div>

        {/* 4. 发到哪个小队 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 14,
            boxShadow: '0 4px 14px rgba(30,27,75,0.06)',
          }}
        >
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: COLORS.indigoDeep,
              marginBottom: 10,
            }}
          >
            发到哪个小队
          </div>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: 7}}>
            {['猛攻小分队', '深夜车队', '不绑定小队'].map((name, idx) => {
              const active = idx === 0;
              return (
                <div
                  key={name}
                  style={{
                    padding: '7px 11px',
                    borderRadius: 9,
                    backgroundColor: active ? COLORS.indigoSoft : COLORS.pageBg,
                    border: `1.5px solid ${active ? COLORS.indigoMid : '#e5e7eb'}`,
                    color: active ? COLORS.indigoMain : '#374151',
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  {name}
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. 预设车队标签（最多选 2 个，无自由文本备注） */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 14,
            boxShadow: '0 4px 14px rgba(30,27,75,0.06)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10,
            }}
          >
            <div style={{fontSize: 15, fontWeight: 700, color: COLORS.indigoDeep}}>车队标签</div>
            <div style={{fontSize: 11, color: '#9ca3af'}}>{selectedTags.length}/2（可选）</div>
          </div>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: 7}}>
            {ROOM_NOTE_PRESETS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <div
                  key={tag}
                  style={{
                    padding: '7px 11px',
                    borderRadius: 9,
                    backgroundColor: active ? COLORS.indigoSoft : COLORS.pageBg,
                    border: `1.5px solid ${active ? COLORS.indigoMid : '#e5e7eb'}`,
                    color: active ? COLORS.indigoMain : '#374151',
                    fontSize: 12.5,
                    fontWeight: 600,
                    boxShadow: active ? '0 3px 8px rgba(67,56,202,0.18)' : 'none',
                  }}
                >
                  {tag}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 底部主发车按钮 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: '10px 16px 16px',
          background: 'linear-gradient(180deg, rgba(244,246,251,0) 0%, #f4f6fb 30%)',
          zIndex: 25,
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
            boxShadow: '0 5px 14px rgba(30,27,75,0.26)',
          }}
        >
          发起「{selectedGameName}」车队
        </div>
      </div>

      {/* 轻 Toast 提示 */}
      {toastText && (
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'rgba(17, 24, 39, 0.9)',
            color: '#bbf7d0',
            padding: '7px 14px',
            borderRadius: 18,
            fontSize: 12,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            zIndex: 70,
            border: '1px solid rgba(74,222,128,0.4)',
            boxShadow: '0 8px 20px rgba(0,0,0,0.32)',
          }}
        >
          ✓ {toastText}
        </div>
      )}

      {/* 18 项常用游戏/活动目录弹窗 */}
      {catalogModalVisible && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: `rgba(15, 23, 42, ${0.58 * modalProgress})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px 14px',
            zIndex: 60,
          }}
        >
          <div
            style={{
              width: '100%',
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: '18px 14px 16px',
              boxShadow: '0 18px 46px rgba(15,23,42,0.36)',
              transform: `scale(${interpolate(modalProgress, [0, 1], [0.9, 1])}) translateY(${interpolate(modalProgress, [0, 1], [16, 0])}px)`,
              opacity: interpolate(modalProgress, [0, 0.3, 1], [0, 1, 1], {
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <div
              style={{
                fontSize: 17,
                fontWeight: 700,
                color: COLORS.indigoDeep,
                textAlign: 'center',
              }}
            >
              添加新游戏
            </div>
            <div
              style={{
                marginTop: 4,
                fontSize: 11.5,
                color: '#6b7280',
                textAlign: 'center',
              }}
            >
              从常用列表中选择添加（共 18 项）
            </div>

            <div style={{marginTop: 12, fontSize: 11.5, color: '#4b5563', marginBottom: 6}}>
              选择游戏 / 活动
            </div>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>
              {EXTRA_GAME_CATALOG.map((item) => {
                const isSelected = catalogSelectedName === item.name;
                const isHighlight = catalogHighlightName === item.name;
                return (
                  <div
                    key={item.name}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      padding: '5px 8px',
                      borderRadius: 8,
                      backgroundColor: isSelected
                        ? COLORS.indigoDeep
                        : isHighlight
                          ? '#dcfce7'
                          : COLORS.pageBg,
                      border: `1.5px solid ${
                        isSelected
                          ? COLORS.indigoDeep
                          : isHighlight
                            ? '#22c55e'
                            : '#e5e7eb'
                      }`,
                      color: isSelected
                        ? '#ffffff'
                        : isHighlight
                          ? '#15803d'
                          : '#1f2937',
                      transform: isHighlight || isSelected ? 'scale(1.05)' : 'scale(1)',
                    }}
                  >
                    <span style={{fontSize: 11.5, fontWeight: 600}}>{item.name}</span>
                    <span style={{fontSize: 9.5, opacity: 0.72}}>{item.defaultSize}人</span>
                  </div>
                );
              })}
            </div>

            <div style={{marginTop: 14, display: 'flex', gap: 10}}>
              <div
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: '#f3f4f6',
                  color: '#4b5563',
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                取消
              </div>
              <div
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 18,
                  background: 'linear-gradient(135deg, #312e81 0%, #1e1b4b 100%)',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                添加
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
