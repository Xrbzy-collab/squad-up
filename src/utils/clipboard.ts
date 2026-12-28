export type ParsedInviteType = 'squad' | 'room'

export interface ParsedInvite {
  type: ParsedInviteType
  code: string
}

const HANDLED_STORAGE_KEY = 'ready_lema_handled_invites_v1'
const MAX_HANDLED_COUNT = 30

const memoryHandled = new Set<string>()
let storageLoaded = false
let pendingForegroundCheck = false

export function markAppForeground(): void {
  pendingForegroundCheck = true
}

export function consumeForegroundCheck(): boolean {
  if (!pendingForegroundCheck) return false
  pendingForegroundCheck = false
  return true
}

function makeKey(type: ParsedInviteType, code: string): string {
  return `${type}:${code}`
}

function ensureLoaded() {
  if (storageLoaded) return
  storageLoaded = true
  try {
    const raw = uni.getStorageSync(HANDLED_STORAGE_KEY)
    if (Array.isArray(raw)) {
      raw.forEach((item) => {
        if (typeof item === 'string' && item) {
          memoryHandled.add(item)
        }
      })
    }
  } catch {
    // ignore storage read errors
  }
}

export function isClipboardHandled(type: ParsedInviteType, code: string): boolean {
  ensureLoaded()
  return memoryHandled.has(makeKey(type, code))
}

export function markClipboardHandled(type: ParsedInviteType, code: string): void {
  if (!code) return
  ensureLoaded()
  const key = makeKey(type, code)
  // 移到末尾保持最近顺序
  if (memoryHandled.has(key)) {
    memoryHandled.delete(key)
  }
  memoryHandled.add(key)

  const list = Array.from(memoryHandled)
  const trimmed =
    list.length > MAX_HANDLED_COUNT ? list.slice(list.length - MAX_HANDLED_COUNT) : list
  memoryHandled.clear()
  trimmed.forEach((item) => memoryHandled.add(item))

  try {
    uni.setStorageSync(HANDLED_STORAGE_KEY, trimmed)
  } catch {
    // ignore storage write errors
  }
}

export function parseInviteFromText(text: string): ParsedInvite | null {
  const clean = (text || '').trim()
  if (!clean) return null

  const squadKeywordMatch = clean.match(
    /(?:6\s*位口令|小队口令|入队口令|口令)\s*[:：]?\s*(\d{6})(?!\d)/,
  )
  if (squadKeywordMatch && squadKeywordMatch[1]) {
    return { type: 'squad', code: squadKeywordMatch[1] }
  }

  const roomKeywordMatch = clean.match(/(?:房间号|车队号)\s*[:：]?\s*(\d{4})(?!\d)/)
  if (roomKeywordMatch && roomKeywordMatch[1]) {
    return { type: 'room', code: roomKeywordMatch[1] }
  }

  if (/Ready\s*了吗/i.test(clean)) {
    const sixDigitMatch = clean.match(/(?:^|\D)(\d{6})(?:\D|$)/)
    if (sixDigitMatch && sixDigitMatch[1]) {
      return { type: 'squad', code: sixDigitMatch[1] }
    }
    const fourDigitMatch = clean.match(/(?:^|\D)(\d{4})(?:\D|$)/)
    if (fourDigitMatch && fourDigitMatch[1]) {
      return { type: 'room', code: fourDigitMatch[1] }
    }
  }

  return null
}

export function readClipboardText(): Promise<string> {
  return new Promise((resolve) => {
    if (typeof uni === 'undefined' || typeof uni.getClipboardData !== 'function') {
      resolve('')
      return
    }
    try {
      uni.getClipboardData({
        success(res) {
          resolve(typeof res?.data === 'string' ? res.data : '')
        },
        fail() {
          resolve('')
        },
      })
    } catch {
      resolve('')
    }
  })
}
