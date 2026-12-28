import {
  DEFAULT_REMIND_BEFORE_MINUTES,
  MAX_REMIND_BEFORE_MINUTES,
  REMINDER_TEMPLATE_ID,
} from '@/config/app'

const REMIND_STORAGE_KEY = 'ready_lema_remind_minutes_v1'

export type SubscribeResult = 'accept' | 'reject' | 'unsupported'

export function getPreferredRemindMinutes(): number {
  try {
    const raw = uni.getStorageSync(REMIND_STORAGE_KEY)
    if (
      typeof raw === 'number' &&
      Number.isFinite(raw) &&
      raw >= 0 &&
      raw <= MAX_REMIND_BEFORE_MINUTES
    ) {
      return Math.round(raw)
    }
  } catch {
    // ignore storage read errors
  }
  return DEFAULT_REMIND_BEFORE_MINUTES
}

export function savePreferredRemindMinutes(minutes: number): void {
  const safe = Math.max(0, Math.min(MAX_REMIND_BEFORE_MINUTES, Math.round(minutes)))
  try {
    uni.setStorageSync(REMIND_STORAGE_KEY, safe)
  } catch {
    // ignore storage write errors
  }
}

export function requestReminderSubscribe(): Promise<SubscribeResult> {
  return new Promise((resolve) => {
    if (typeof uni === 'undefined' || typeof uni.requestSubscribeMessage !== 'function') {
      resolve('unsupported')
      return
    }
    try {
      uni.requestSubscribeMessage({
        tmplIds: [REMINDER_TEMPLATE_ID],
        success(res) {
          const map = res as unknown as Record<string, string | undefined>
          if (map && map[REMINDER_TEMPLATE_ID] === 'accept') {
            resolve('accept')
          } else {
            resolve('reject')
          }
        },
        fail() {
          resolve('unsupported')
        },
      })
    } catch {
      resolve('unsupported')
    }
  })
}
