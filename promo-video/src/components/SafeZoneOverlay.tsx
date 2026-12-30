import React from 'react';
import {FONT_FAMILY, SAFE_ZONE, VIDEO_HEIGHT, VIDEO_WIDTH} from '../theme';

interface SafeZoneOverlayProps {
  visible: boolean;
}

export const SafeZoneOverlay: React.FC<SafeZoneOverlayProps> = ({visible}) => {
  if (!visible) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 999,
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* 顶部遮挡区 >= 170px */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 170,
          backgroundColor: 'rgba(239,68,68,0.22)',
          borderBottom: '2px dashed rgba(248,113,113,0.9)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingBottom: 6,
          color: '#fecaca',
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        顶部预留 170px
      </div>

      {/* 底部遮挡区 >= 320px */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 320,
          backgroundColor: 'rgba(239,68,68,0.22)',
          borderTop: '2px dashed rgba(248,113,113,0.9)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: 6,
          color: '#fecaca',
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        底部预留 320px (y &gt; 1600)
      </div>

      {/* 右侧互动栏 >= 135px */}
      <div
        style={{
          position: 'absolute',
          top: 170,
          bottom: 320,
          right: 0,
          width: 135,
          backgroundColor: 'rgba(245,158,11,0.22)',
          borderLeft: '2px dashed rgba(251,191,36,0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fef3c7',
          fontSize: 20,
          fontWeight: 700,
          writingMode: 'vertical-rl',
        }}
      >
        右侧互动栏 135px
      </div>

      {/* 安全中心线 x = 515 */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: SAFE_ZONE.CENTER_X,
          width: 1,
          borderLeft: '1px dashed rgba(74,222,128,0.55)',
        }}
      />

      {/* 安全框 */}
      <div
        style={{
          position: 'absolute',
          left: SAFE_ZONE.CENTER_X - SAFE_ZONE.CONTENT_MAX_WIDTH / 2,
          top: SAFE_ZONE.TOP,
          width: SAFE_ZONE.CONTENT_MAX_WIDTH,
          height: SAFE_ZONE.BOTTOM_MAX_Y - SAFE_ZONE.TOP,
          border: '2px solid rgba(74,222,128,0.45)',
          boxSizing: 'border-box',
        }}
      />

      {/* 分辨率标签 */}
      <div
        style={{
          position: 'absolute',
          top: 18,
          left: 20,
          color: '#ffffff',
          fontSize: 18,
          opacity: 0.7,
        }}
      >
        {VIDEO_WIDTH}×{VIDEO_HEIGHT} 安全区调试
      </div>
    </div>
  );
};
