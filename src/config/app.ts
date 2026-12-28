import type { GameOption } from '@/types/squad'

/**
 * 开发演示开关：
 * - true：使用本地 Mock 数据（无需开通云开发即可完整体验所有流程）
 * - false：连接真实微信云开发（需先填写下方 CLOUD_ENV_ID 并部署云函数）
 */
export const USE_MOCK = false

/**
 * 微信云开发环境 ID（在微信开发者工具 -> 云开发 -> 设置 中查看）
 * 当 USE_MOCK = false 时生效；留空则使用默认环境。
 */
export const CLOUD_ENV_ID = 'squad-up-d7gogfu09d1d7c5b6'

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 20
export const MAX_NOTE_LENGTH = 40
export const MAX_MAYBE_NOTE_LENGTH = 20
export const MAX_GAME_NAME_LENGTH = 12
export const MAX_NICKNAME_LENGTH = 16
export const MAX_SQUAD_NAME_LENGTH = 16

/** 微信一次性订阅消息模板（日程提醒 9296：thing1 / time2 / thing4） */
export const REMINDER_TEMPLATE_ID = '52qabU2-9aYG6NMVW1utC9G7PlS2xJ_-4gQkUC0Ix4o'
export const DEFAULT_REMIND_BEFORE_MINUTES = 10
export const MIN_REMIND_BEFORE_MINUTES = 1
export const MAX_REMIND_BEFORE_MINUTES = 120
export const REMIND_BEFORE_OPTIONS = [5, 10, 15, 30] as const

export const PRESET_GAMES: GameOption[] = [
  { id: 'preset-delta', name: '三角洲', defaultSize: 3, isPreset: true },
  { id: 'preset-lol', name: 'LOL', defaultSize: 5, isPreset: true },
  { id: 'preset-val', name: '瓦', defaultSize: 5, isPreset: true },
]

/** 可添加的常用游戏/活动目录（个人主体过审去自由输入） */
export const EXTRA_GAME_CATALOG: Array<{ name: string; defaultSize: number }> = [
  { name: 'CS2', defaultSize: 5 },
  { name: '王者荣耀', defaultSize: 5 },
  { name: 'APEX', defaultSize: 3 },
  { name: '永劫无间', defaultSize: 3 },
  { name: '和平精英', defaultSize: 4 },
  { name: 'DOTA2', defaultSize: 5 },
  { name: '金铲铲', defaultSize: 4 },
  { name: '守望先锋', defaultSize: 5 },
  { name: '绝地求生', defaultSize: 4 },
  { name: '英雄联盟手游', defaultSize: 5 },
  { name: '第五人格', defaultSize: 4 },
  { name: '鹅鸭杀', defaultSize: 8 },
  { name: '怪物猎人', defaultSize: 4 },
  { name: '我的世界', defaultSize: 6 },
  { name: '桌游聚会', defaultSize: 6 },
  { name: '剧本杀', defaultSize: 6 },
  { name: '羽毛球', defaultSize: 4 },
  { name: '台球', defaultSize: 4 },
]

export const ROOM_NOTE_PRESETS = [
  '娱乐别压力',
  '认真冲分',
  '语音开麦',
  '缺人速来',
  '新手友好',
  '准时发车',
  '来个补位',
  '休闲摸鱼',
] as const

export const MAX_ROOM_NOTE_TAGS = 2

export const MAYBE_NOTE_PRESETS = [
  '晚 15 分钟',
  '晚 30 分钟',
  '晚 1 小时',
  '看加班情况',
  '先观望一下',
] as const

export const SQUAD_NAME_PRESETS = [
  '猛攻小分队',
  '深夜车队',
  '宿舍五黑队',
  '快乐开黑屋',
  '上分固定团',
  '周末约局队',
  '摸鱼突击队',
  '老友车队',
] as const

export const SQUAD_SUFFIX_PRESETS = ['', '一队', '二队', '三队'] as const

export const QUICK_PLAYER_COUNTS = [2, 3, 4, 5] as const

export const STATUS_LABEL_MAP: Record<string, string> = {
  open: '招人中',
  checking: '点名中',
  finished: '已结束',
  cancelled: '已解散',
}

export const MEMBER_STATE_LABEL_MAP: Record<string, string> = {
  joined: '已上车',
  waitlist: '候补中',
  maybe: '待定',
  declined: '鸽了',
}
