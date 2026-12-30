export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_FPS = 30;

/** 严格复用小程序 src/App.vue 与 src/pages.json 配色 */
export const COLORS = {
  indigoDeep: '#1e1b4b',
  indigoMain: '#312e81',
  indigoMid: '#4338ca',
  indigoAccent: '#4f46e5',
  indigoLight: '#818cf8',
  indigoBorder: '#c7d2fe',
  indigoSoft: '#eef2ff',

  readyGreen: '#22c55e',
  readyGreenDark: '#16a34a',
  readyGreenDeep: '#15803d',
  readyGreenBright: '#4ade80',
  readyGreenLight: '#dcfce7',
  readyGreenBorder: '#86efac',
  readyGreenBg: '#f0fdf4',

  amber: '#f59e0b',
  amberDark: '#d97706',
  amberText: '#b45309',
  amberSoft: '#fef3c7',

  pageBg: '#f4f6fb',
  cardBg: '#ffffff',
  borderGray: '#e5e7eb',
  textPrimary: '#111827',
  textSecondary: '#374151',
  textMuted: '#6b7280',
  textSubtle: '#9ca3af',

  bgDark: '#0b0a1f',
  bgObsidian: '#070614',
} as const;

export const FONT_FAMILY =
  "'Noto Sans CJK SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, sans-serif";

/**
 * 抖音竖屏安全区硬约束：
 * - 顶部 >= 170px（避开顶部搜索/导航栏）
 * - 底部 >= 320px（避开视频文案、话题标签、音乐滚条） -> y <= 1585px
 * - 右侧 >= 135px（避开头像、点赞、评论、收藏、分享栏） -> x <= 940px
 * - 核心视觉以 x = 515px 居中，宽度 <= 820px（x ∈ [105, 925]）
 */
export const SAFE_ZONE = {
  TOP: 175,
  BOTTOM: 325,
  BOTTOM_MAX_Y: 1585,
  RIGHT: 140,
  RIGHT_MAX_X: 940,
  CENTER_X: 515,
  CONTENT_MAX_WIDTH: 820,
} as const;

/** 0.1.1 过审版预设常量，对齐 src/config/app.ts */
export const PRESET_GAMES = [
  {name: '三角洲', defaultSize: 3},
  {name: 'LOL', defaultSize: 5},
  {name: '瓦', defaultSize: 5},
] as const;

export const EXTRA_GAME_CATALOG = [
  {name: 'CS2', defaultSize: 5},
  {name: '王者荣耀', defaultSize: 5},
  {name: 'APEX', defaultSize: 3},
  {name: '永劫无间', defaultSize: 3},
  {name: '和平精英', defaultSize: 4},
  {name: 'DOTA2', defaultSize: 5},
  {name: '金铲铲', defaultSize: 4},
  {name: '守望先锋', defaultSize: 5},
  {name: '绝地求生', defaultSize: 4},
  {name: '英雄联盟手游', defaultSize: 5},
  {name: '第五人格', defaultSize: 4},
  {name: '鹅鸭杀', defaultSize: 8},
  {name: '怪物猎人', defaultSize: 4},
  {name: '我的世界', defaultSize: 6},
  {name: '桌游聚会', defaultSize: 6},
  {name: '剧本杀', defaultSize: 6},
  {name: '羽毛球', defaultSize: 4},
  {name: '台球', defaultSize: 4},
] as const;

export const ROOM_NOTE_PRESETS = [
  '娱乐别压力',
  '认真冲分',
  '语音开麦',
  '缺人速来',
  '新手友好',
  '准时发车',
  '来个补位',
  '休闲摸鱼',
] as const;

export const QUICK_PLAYER_COUNTS = [2, 3, 4, 5] as const;
export const REMIND_BEFORE_OPTIONS = [5, 10, 15, 30] as const;
