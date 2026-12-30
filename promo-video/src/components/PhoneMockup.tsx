import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONT_FAMILY} from '../theme';

export const PHONE_OUTER_WIDTH = 540;
export const PHONE_OUTER_HEIGHT = 1080;
const BEZEL = 14;
export const PHONE_SCREEN_WIDTH = PHONE_OUTER_WIDTH - BEZEL * 2; // 512
export const PHONE_SCREEN_HEIGHT = PHONE_OUTER_HEIGHT - BEZEL * 2; // 1052
const LOGICAL_WIDTH = 375;
export const PHONE_SCALE = PHONE_SCREEN_WIDTH / LOGICAL_WIDTH; // ~1.3653
export const PHONE_LOGICAL_HEIGHT = PHONE_SCREEN_HEIGHT / PHONE_SCALE; // ~770.5

export const NAV_HEADER_HEIGHT = 82; // 34 status bar + 48 nav bar

interface PhoneMockupProps {
  title: string;
  showBack?: boolean;
  rotateY?: number;
  rotateX?: number;
  scale?: number;
  translateY?: number;
  translateX?: number;
  glowColor?: string;
  glowOpacity?: number;
  children: React.ReactNode;
}

export const PhoneMockup: React.FC<PhoneMockupProps> = ({
  title,
  showBack = false,
  rotateY = 0,
  rotateX = 0,
  scale = 1,
  translateY = 0,
  translateX = 0,
  glowColor = COLORS.indigoAccent,
  glowOpacity = 0.38,
  children,
}) => {
  return (
    <div
      style={{
        position: 'relative',
        width: PHONE_OUTER_WIDTH,
        height: PHONE_OUTER_HEIGHT,
        transform: `perspective(1800px) translate3d(${translateX}px, ${translateY}px, 0) scale(${scale}) rotateY(${rotateY}deg) rotateX(${rotateX}deg)`,
        transformStyle: 'preserve-3d',
      }}
    >
      {/* 氛围光晕 */}
      <div
        style={{
          position: 'absolute',
          inset: -28,
          borderRadius: 82,
          background: `radial-gradient(circle at 50% 45%, ${glowColor} 0%, rgba(79,70,229,0) 70%)`,
          opacity: glowOpacity,
          filter: 'blur(34px)',
          pointerEvents: 'none',
        }}
      />

      {/* 深靛蓝金属中框 */}
      <div
        style={{
          position: 'relative',
          width: PHONE_OUTER_WIDTH,
          height: PHONE_OUTER_HEIGHT,
          borderRadius: 62,
          padding: BEZEL,
          background:
            'linear-gradient(155deg, #4f46e5 0%, #26235c 35%, #11102a 70%, #312e81 100%)',
          boxShadow:
            '0 36px 90px rgba(0, 0, 0, 0.58), inset 0 1px 2px rgba(255,255,255,0.28), inset 0 -2px 6px rgba(0,0,0,0.6)',
          boxSizing: 'border-box',
        }}
      >
        {/* 屏幕内容区 */}
        <div
          style={{
            position: 'relative',
            width: PHONE_SCREEN_WIDTH,
            height: PHONE_SCREEN_HEIGHT,
            borderRadius: 48,
            overflow: 'hidden',
            backgroundColor: COLORS.pageBg,
          }}
        >
          {/* 375px 逻辑视口等比缩放，1:1 对齐 750rpx */}
          <div
            style={{
              width: LOGICAL_WIDTH,
              height: PHONE_LOGICAL_HEIGHT,
              transform: `scale(${PHONE_SCALE})`,
              transformOrigin: 'top left',
              position: 'relative',
              backgroundColor: COLORS.pageBg,
              fontFamily: FONT_FAMILY,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* 顶部状态栏 + 微信小程序导航栏 */}
            <div
              style={{
                flexShrink: 0,
                height: NAV_HEADER_HEIGHT,
                backgroundColor: COLORS.indigoDeep,
                color: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                zIndex: 40,
              }}
            >
              {/* 状态栏 */}
              <div
                style={{
                  height: 34,
                  padding: '0 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 0.3,
                }}
              >
                <span>20:45</span>
                {/* 灵动岛 */}
                <div
                  style={{
                    width: 84,
                    height: 20,
                    borderRadius: 12,
                    backgroundColor: '#05040d',
                    marginLeft: 10,
                  }}
                />
                {/* 信号 & 电量图标 */}
                <div style={{display: 'flex', alignItems: 'center', gap: 5}}>
                  <div style={{display: 'flex', alignItems: 'flex-end', gap: 1.5, height: 10}}>
                    {[4, 6, 8, 10].map((h) => (
                      <div
                        key={h}
                        style={{
                          width: 2.5,
                          height: h,
                          borderRadius: 1,
                          backgroundColor: '#ffffff',
                        }}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      width: 20,
                      height: 10,
                      borderRadius: 2.5,
                      border: '1.2px solid rgba(255,255,255,0.85)',
                      padding: 1.2,
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <div
                      style={{
                        width: '82%',
                        height: '100%',
                        borderRadius: 1.2,
                        backgroundColor: COLORS.readyGreenBright,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* 小程序导航栏 */}
              <div
                style={{
                  height: 48,
                  padding: '0 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                {showBack && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 14,
                      display: 'flex',
                      alignItems: 'center',
                      fontSize: 22,
                      fontWeight: 400,
                      color: '#ffffff',
                    }}
                  >
                    ‹
                  </div>
                )}
                <div style={{fontSize: 16, fontWeight: 700, letterSpacing: 0.4}}>{title}</div>
                {/* 微信胶囊按钮 */}
                <div
                  style={{
                    position: 'absolute',
                    right: 12,
                    width: 78,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-evenly',
                    boxSizing: 'border-box',
                  }}
                >
                  <div style={{display: 'flex', alignItems: 'center', gap: 2.5}}>
                    <div style={{width: 3.2, height: 3.2, borderRadius: 2, backgroundColor: '#fff'}} />
                    <div style={{width: 4.5, height: 4.5, borderRadius: 3, backgroundColor: '#fff'}} />
                    <div style={{width: 3.2, height: 3.2, borderRadius: 2, backgroundColor: '#fff'}} />
                  </div>
                  <div style={{width: 1, height: 14, backgroundColor: 'rgba(255,255,255,0.26)'}} />
                  <div
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      border: '1.8px solid #fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxSizing: 'border-box',
                    }}
                  >
                    <div style={{width: 5, height: 5, borderRadius: 3, backgroundColor: '#fff'}} />
                  </div>
                </div>
              </div>
            </div>

            {/* 页面内容槽 */}
            <div style={{position: 'relative', flex: 1, overflow: 'hidden'}}>{children}</div>

            {/* 底部 Home Indicator */}
            <div
              style={{
                position: 'absolute',
                bottom: 6,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 120,
                height: 4,
                borderRadius: 2,
                backgroundColor: 'rgba(17,24,39,0.22)',
                zIndex: 100,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

interface TapCursorProps {
  /** 逻辑 375px 坐标系下的 X */
  x: number;
  /** 逻辑 375px 坐标系下的 Y（相对于导航栏下方内容区） */
  y: number;
  /** 触发点击的局部帧 */
  triggerFrame: number;
  color?: string;
}

export const TapCursor: React.FC<TapCursorProps> = ({
  x,
  y,
  triggerFrame,
  color = COLORS.readyGreen,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const local = frame - triggerFrame;
  if (local < -10 || local > 22) return null;

  const enterOpacity = interpolate(local, [-10, -3, 14, 22], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pressScale =
    local < 0
      ? 1
      : local < 5
        ? interpolate(local, [0, 4], [1, 0.78], {extrapolateRight: 'clamp'})
        : spring({
            frame: local - 4,
            fps,
            from: 0.78,
            to: 1,
            config: {damping: 12, stiffness: 260},
          });

  const rippleProgress = interpolate(local, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 0,
        height: 0,
        pointerEvents: 'none',
        zIndex: 200,
        opacity: enterOpacity,
      }}
    >
      {/* 扩散波纹 */}
      {local >= 0 && (
        <div
          style={{
            position: 'absolute',
            left: -32,
            top: -32,
            width: 64,
            height: 64,
            borderRadius: 32,
            border: `3px solid ${color}`,
            backgroundColor: color === COLORS.readyGreen ? 'rgba(34,197,94,0.22)' : 'rgba(99,102,241,0.2)',
            transform: `scale(${0.4 + rippleProgress * 1.15})`,
            opacity: 1 - rippleProgress,
          }}
        />
      )}
      {/* 模拟指尖圆点 */}
      <div
        style={{
          position: 'absolute',
          left: -17,
          top: -17,
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: 'rgba(255,255,255,0.88)',
          border: `2.5px solid ${color}`,
          boxShadow: '0 6px 16px rgba(15,23,42,0.28)',
          transform: `scale(${pressScale})`,
        }}
      />
    </div>
  );
};
