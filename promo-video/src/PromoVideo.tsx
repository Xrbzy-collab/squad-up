import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import {SafeZoneOverlay} from './components/SafeZoneOverlay';
import {SubtitleBar} from './components/SubtitleBar';
import {SCENES_TIMING} from './generated/voiceover-timing';
import {Scene1Hook} from './scenes/Scene1Hook';
import {Scene2Squad} from './scenes/Scene2Squad';
import {Scene3Create} from './scenes/Scene3Create';
import {Scene4Clipboard} from './scenes/Scene4Clipboard';
import {Scene5Ready} from './scenes/Scene5Ready';
import {Scene6Outro} from './scenes/Scene6Outro';
import {COLORS} from './theme';

export interface PromoVideoProps {
  showSafeZone?: boolean;
}

export const PromoVideo: React.FC<PromoVideoProps> = ({showSafeZone = false}) => {
  const renderScene = (id: (typeof SCENES_TIMING)[number]['id'], durationInFrames: number) => {
    switch (id) {
      case 'hook':
        return <Scene1Hook durationInFrames={durationInFrames} />;
      case 'squad':
        return <Scene2Squad durationInFrames={durationInFrames} />;
      case 'create':
        return <Scene3Create durationInFrames={durationInFrames} />;
      case 'clipboard':
        return <Scene4Clipboard durationInFrames={durationInFrames} />;
      case 'ready':
        return <Scene5Ready durationInFrames={durationInFrames} />;
      case 'outro':
        return <Scene6Outro durationInFrames={durationInFrames} />;
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: COLORS.bgDark,
        overflow: 'hidden',
      }}
    >
      {/* 6 段分镜 + 对应旁白音轨（不内置 BGM，方便发抖音时配曲库热门音乐） */}
      {SCENES_TIMING.map((scene) => (
        <Sequence
          key={scene.id}
          name={`Scene-${scene.id}`}
          from={scene.startFrame}
          durationInFrames={scene.durationInFrames}
        >
          {renderScene(scene.id, scene.durationInFrames)}
          <Sequence from={scene.leadFrames} layout="none">
            <Audio src={staticFile(scene.audioFile)} volume={1.0} />
          </Sequence>
        </Sequence>
      ))}

      {/* 全局抖音安全区 1~2 行字幕 */}
      <SubtitleBar scenes={SCENES_TIMING} />

      {/* 安全区辅助线（默认关闭，仅调试使用） */}
      <SafeZoneOverlay visible={showSafeZone} />
    </div>
  );
};
