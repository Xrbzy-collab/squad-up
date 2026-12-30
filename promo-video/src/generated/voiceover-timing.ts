// 此文件由 scripts/generate-voiceover.py 自动生成，请勿手动编辑
export const FPS = 30;
export const TOTAL_DURATION_FRAMES = 1095;

export interface SubtitleCue {
  text: string;
  highlight: string;
  startFrame: number;
  endFrame: number;
}

export interface SceneTiming {
  id: 'hook' | 'squad' | 'create' | 'clipboard' | 'ready' | 'outro';
  audioFile: string;
  startFrame: number;
  durationInFrames: number;
  audioDurationSec: number;
  audioFrames: number;
  leadFrames: number;
  subtitles: SubtitleCue[];
}

export const SCENES_TIMING: SceneTiming[] = [
  {
    "id": "hook",
    "audioFile": "audio/vo-1-hook.mp3",
    "startFrame": 0,
    "durationInFrames": 144,
    "audioDurationSec": 4.296,
    "audioFrames": 129,
    "leadFrames": 3,
    "subtitles": [
      {
        "text": "开黑凑人还在群里刷屏？",
        "highlight": "群里刷屏",
        "startFrame": 3,
        "endFrame": 66
      },
      {
        "text": "三秒发车，全员准时上线！",
        "highlight": "三秒发车",
        "startFrame": 66,
        "endFrame": 140
      }
    ]
  },
  {
    "id": "squad",
    "audioFile": "audio/vo-2-squad.mp3",
    "startFrame": 144,
    "durationInFrames": 140,
    "audioDurationSec": 4.272,
    "audioFrames": 129,
    "leadFrames": 3,
    "subtitles": [
      {
        "text": "固定开黑小队，一次入队",
        "highlight": "固定开黑小队",
        "startFrame": 3,
        "endFrame": 55
      },
      {
        "text": "队友发车首页实时直达，零延迟秒切",
        "highlight": "零延迟秒切",
        "startFrame": 55,
        "endFrame": 138
      }
    ]
  },
  {
    "id": "create",
    "audioFile": "audio/vo-3-create.mp3",
    "startFrame": 284,
    "durationInFrames": 261,
    "audioDurationSec": 8.304,
    "audioFrames": 250,
    "leadFrames": 3,
    "subtitles": [
      {
        "text": "内置三角洲、LOL、瓦",
        "highlight": "三角洲、LOL、瓦",
        "startFrame": 3,
        "endFrame": 53
      },
      {
        "text": "一键添加 CS2、王者、剧本杀等\n十八项常用活动",
        "highlight": "十八项常用活动",
        "startFrame": 53,
        "endFrame": 168
      },
      {
        "text": "支持 2~20 人定制\n和一键个人默认！",
        "highlight": "2~20 人定制",
        "startFrame": 168,
        "endFrame": 259
      }
    ]
  },
  {
    "id": "clipboard",
    "audioFile": "audio/vo-4-clipboard.mp3",
    "startFrame": 545,
    "durationInFrames": 141,
    "audioDurationSec": 4.32,
    "audioFrames": 130,
    "leadFrames": 3,
    "subtitles": [
      {
        "text": "群里复制口令，切回小程序自动识别",
        "highlight": "自动识别",
        "startFrame": 3,
        "endFrame": 88
      },
      {
        "text": "底部浮条一键上车",
        "highlight": "一键上车",
        "startFrame": 88,
        "endFrame": 139
      }
    ]
  },
  {
    "id": "ready",
    "audioFile": "audio/vo-5-ready.mp3",
    "startFrame": 686,
    "durationInFrames": 214,
    "audioDurationSec": 6.216,
    "audioFrames": 187,
    "leadFrames": 3,
    "subtitles": [
      {
        "text": "满员自动顺位候补",
        "highlight": "自动顺位候补",
        "startFrame": 3,
        "endFrame": 42
      },
      {
        "text": "开黑前微信服务通知准时叫醒",
        "highlight": "微信服务通知",
        "startFrame": 42,
        "endFrame": 105
      },
      {
        "text": "房主一键 Ready 点名",
        "highlight": "Ready 点名",
        "startFrame": 105,
        "endFrame": 150
      },
      {
        "text": "全员就位立刻开冲！",
        "highlight": "立刻开冲",
        "startFrame": 150,
        "endFrame": 198
      }
    ]
  },
  {
    "id": "outro",
    "audioFile": "audio/vo-6-outro.mp3",
    "startFrame": 900,
    "durationInFrames": 195,
    "audioDurationSec": 5.712,
    "audioFrames": 172,
    "leadFrames": 3,
    "subtitles": [
      {
        "text": "Ready 了吗\n专为熟人开黑打造的轻量神器",
        "highlight": "Ready 了吗",
        "startFrame": 3,
        "endFrame": 96
      },
      {
        "text": "下一版想加什么功能\n评论区直接敲！",
        "highlight": "评论区直接敲",
        "startFrame": 96,
        "endFrame": 183
      }
    ]
  }
];
