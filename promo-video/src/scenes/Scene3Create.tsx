import React from 'react';
import {Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Backdrop} from '../components/Backdrop';
import {MiniCreateScreen} from '../components/MiniCreateScreen';
import {PHONE_OUTER_WIDTH, PhoneMockup, TapCursor} from '../components/PhoneMockup';
import {SceneHeadline} from '../components/SceneHeadline';
import {COLORS, FONT_FAMILY, SAFE_ZONE} from '../theme';

interface Scene3CreateProps {
  durationInFrames: number;
}

const SCAN_GAMES = ['CS2', '王者荣耀', '剧本杀', '羽毛球'];

export const Scene3Create: React.FC<Scene3CreateProps> = ({durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const openModalAt = Math.round(durationInFrames * 0.12);
  const closeModalAt = Math.round(durationInFrames * 0.48);
  const stepCustomAt = Math.round(durationInFrames * 0.56);
  const saveDefaultAt = Math.round(durationInFrames * 0.69);
  const tag1At = Math.round(durationInFrames * 0.81);
  const tag2At = Math.round(durationInFrames * 0.88);

  const catalogModalVisible = frame >= openModalAt && frame < closeModalAt;
  const cs2Added = frame >= closeModalAt;
  const customCountMode = frame >= stepCustomAt && frame < saveDefaultAt + 12;

  // 在弹窗打开期间快速扫光 CS2 / 王者荣耀 / 剧本杀 / 羽毛球，最后选中 CS2
  let catalogHighlightName = '';
  if (catalogModalVisible) {
    const scanProgress = (frame - openModalAt) / Math.max(1, closeModalAt - openModalAt);
    const idx = Math.min(SCAN_GAMES.length - 1, Math.floor(scanProgress * SCAN_GAMES.length));
    catalogHighlightName = SCAN_GAMES[idx];
  }

  // 自定义人数 6 -> 8 -> 10 跳动演示 2~20 人
  const steppedPlayers =
    frame >= stepCustomAt + 16
      ? 10
      : frame >= stepCustomAt + 8
        ? 8
        : frame >= stepCustomAt
          ? 6
          : 5;
  const displayMaxPlayers = customCountMode ? steppedPlayers : 5;

  const isDefaultSaved = frame >= saveDefaultAt;
  const showToast = frame >= saveDefaultAt && frame < saveDefaultAt + 42;

  const selectedTags: string[] = [];
  if (frame >= tag1At) selectedTags.push('语音开麦');
  if (frame >= tag2At) selectedTags.push('准时发车');

  // 平滑滚动聚焦：上半场看「玩什么」，中场看「几人车 + 默认」，后场看「车队标签」
  const scrollY = interpolate(
    frame,
    [0, closeModalAt, closeModalAt + 20, saveDefaultAt + 8, tag1At - 6, durationInFrames],
    [0, 0, 155, 155, 290, 290],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  const headlineTitle =
    frame < closeModalAt
      ? '18 项常用活动 · 一键添加'
      : frame < tag1At - 8
        ? '2~20 人定制 · 一键设默认'
        : '预设标签 · 3 秒极速发车';

  const enterScale = spring({
    frame,
    fps,
    from: 0.94,
    to: 0.97,
    config: {damping: 16, stiffness: 200},
  });

  return (
    <div style={{position: 'relative', width: '100%', height: '100%', fontFamily: FONT_FAMILY, overflow: 'hidden'}}>
      <Backdrop accent="indigo" />
      <SceneHeadline badge="02 · 发起约局 0.1.1" title={headlineTitle} />

      <Sequence from={openModalAt} layout="none">
        <Audio src={staticFile('sfx/pop.wav')} volume={0.2} />
      </Sequence>
      <Sequence from={closeModalAt} layout="none">
        <Audio src={staticFile('sfx/tap.wav')} volume={0.22} />
      </Sequence>
      <Sequence from={saveDefaultAt} layout="none">
        <Audio src={staticFile('sfx/ready.wav')} volume={0.18} />
      </Sequence>
      <Sequence from={tag1At} layout="none">
        <Audio src={staticFile('sfx/tap.wav')} volume={0.2} />
      </Sequence>
      <Sequence from={tag2At} layout="none">
        <Audio src={staticFile('sfx/tap.wav')} volume={0.2} />
      </Sequence>

      <div
        style={{
          position: 'absolute',
          left: SAFE_ZONE.CENTER_X - PHONE_OUTER_WIDTH / 2,
          top: 332,
        }}
      >
        <PhoneMockup
          title="发起约局"
          showBack
          scale={enterScale}
          rotateY={interpolate(frame, [0, durationInFrames], [4, -2], {extrapolateRight: 'clamp'})}
          glowColor={isDefaultSaved ? COLORS.readyGreen : COLORS.indigoAccent}
          glowOpacity={0.38}
        >
          <MiniCreateScreen
            cs2Added={cs2Added}
            selectedGameName={cs2Added ? 'CS2' : '三角洲'}
            catalogModalVisible={catalogModalVisible}
            catalogEnterFrame={openModalAt}
            catalogHighlightName={catalogHighlightName}
            catalogSelectedName="CS2"
            customCountMode={customCountMode}
            maxPlayers={displayMaxPlayers}
            isDefaultSaved={isDefaultSaved}
            toastText={showToast ? '已设为默认：CS2 · 5人' : ''}
            selectedTags={selectedTags}
            scrollY={scrollY}
          />
          <TapCursor x={312} y={40} triggerFrame={openModalAt} color={COLORS.indigoAccent} />
          <TapCursor x={274} y={544} triggerFrame={closeModalAt - 2} color={COLORS.readyGreen} />
          <TapCursor x={306} y={120} triggerFrame={saveDefaultAt} color={COLORS.readyGreen} />
          <TapCursor x={204} y={366} triggerFrame={tag1At} color={COLORS.indigoAccent} />
          <TapCursor x={204} y={407} triggerFrame={tag2At} color={COLORS.indigoAccent} />
        </PhoneMockup>
      </div>
    </div>
  );
};
