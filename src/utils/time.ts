import type { Room } from '@/types/squad'

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

export function formatDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function formatTimeInputValue(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function parseDateTime(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split('-').map((v) => Number(v))
  const [hh, mm] = timeStr.split(':').map((v) => Number(v))
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0)
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function formatRoomTime(startTime: string | Date, isImmediate: boolean, now = new Date()): string {
  if (isImmediate) return '马上开'
  const date = typeof startTime === 'string' ? new Date(startTime) : startTime
  if (Number.isNaN(date.getTime())) return '待定时间'

  const hhmm = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  const isEvening = date.getHours() >= 18

  if (isSameDay(date, now)) {
    return `${isEvening ? '今晚' : '今天'} ${hhmm}`
  }

  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  if (isSameDay(date, tomorrow)) {
    return `${isEvening ? '明晚' : '明天'} ${hhmm}`
  }

  return `${pad2(date.getMonth() + 1)}月${pad2(date.getDate())}日 ${hhmm}`
}

export interface QuickTimeOption {
  key: string
  label: string
  subLabel?: string
  isImmediate: boolean
  startTime: string
}

export function buildQuickTimeOptions(now = new Date()): QuickTimeOption[] {
  const options: QuickTimeOption[] = [
    {
      key: 'now',
      label: '马上开',
      subLabel: '随时就位',
      isImmediate: true,
      startTime: now.toISOString(),
    },
  ]

  for (const hour of [20, 21, 22]) {
    const target = new Date(now)
    target.setHours(hour, 0, 0, 0)
    let isTomorrow = false
    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1)
      isTomorrow = true
    }
    options.push({
      key: `h${hour}`,
      label: `${isTomorrow ? '明晚' : '今晚'} ${hour}:00`,
      isImmediate: false,
      startTime: target.toISOString(),
    })
  }

  return options
}

export function formatShortClock(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function buildShareTitle(room: Room, readyCount = 0): string {
  const timeText = formatRoomTime(room.startTime, room.isImmediate)
  if (room.status === 'checking') {
    return `【${room.gameName}】正在 Ready 点名！${readyCount}/${room.joinedCount} 已就位，速来`
  }
  const remain = room.maxPlayers - room.joinedCount
  if (remain <= 0) {
    return `【${room.gameName}】${timeText} · ${room.joinedCount}/${room.maxPlayers} 已满（可候补），Ready 了吗？`
  }
  return `【${room.gameName}】${timeText} · ${room.joinedCount}/${room.maxPlayers} 差${remain}人，Ready 了吗？`
}
