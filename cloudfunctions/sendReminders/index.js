const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const REMINDER_TEMPLATE_ID = '52qabU2-9aYG6NMVW1utC9G7PlS2xJ_-4gQkUC0Ix4o'
const DEFAULT_REMIND_BEFORE_MINUTES = 10
const MAX_REMIND_BEFORE_MINUTES = 120
const MP_STATE = process.env.MP_STATE || 'trial'

function pad2(n) {
  return n < 10 ? `0${n}` : String(n)
}

function truncateThing(text, maxLen = 20) {
  const s = String(text || '').trim()
  if (s.length <= maxLen) return s
  return `${s.slice(0, maxLen - 1)}…`
}

/** 将 UTC ISO 时间转换为北京时间 YYYY年MM月DD日 HH:mm */
function formatWeChatTime(isoString) {
  const raw = new Date(isoString)
  if (Number.isNaN(raw.getTime())) return ''
  const bj = new Date(raw.getTime() + 8 * 60 * 60 * 1000)
  return `${bj.getUTCFullYear()}年${pad2(bj.getUTCMonth() + 1)}月${pad2(bj.getUTCDate())}日 ${pad2(
    bj.getUTCHours(),
  )}:${pad2(bj.getUTCMinutes())}`
}

exports.main = async () => {
  const nowMs = Date.now()
  const nowIso = new Date(nowMs).toISOString()
  const minStartMs = nowMs - 2 * 60 * 1000
  const maxStartMs = nowMs + 125 * 60 * 1000

  let sentCount = 0
  let skippedCount = 0
  let failedCount = 0

  try {
    const roomsRes = await db
      .collection('rooms')
      .where({
        status: _.in(['open', 'checking']),
        isImmediate: false,
      })
      .limit(100)
      .get()

    const rooms = (roomsRes.data || []).filter((room) => {
      const startMs = new Date(room.startTime).getTime()
      if (!Number.isFinite(startMs)) return false
      return startMs >= minStartMs && startMs <= maxStartMs
    })

    for (const room of rooms) {
      const startMs = new Date(room.startTime).getTime()
      const membersRes = await db
        .collection('room_members')
        .where({
          roomId: room._id,
          state: 'joined',
          reminderEnabled: true,
        })
        .limit(50)
        .get()

      const members = membersRes.data || []
      const titleText = room.squadName
        ? truncateThing(`${room.gameName} · ${room.squadName}`, 20)
        : truncateThing(`${room.gameName} 开黑车队`, 20)
      const timeText = formatWeChatTime(room.startTime)

      for (const member of members) {
        const remindBefore = Math.min(
          MAX_REMIND_BEFORE_MINUTES,
          Math.max(1, Number(member.remindBeforeMinutes || DEFAULT_REMIND_BEFORE_MINUTES)),
        )
        const triggerMs = startMs - remindBefore * 60 * 1000

        if (nowMs < triggerMs) {
          skippedCount += 1
          continue
        }
        if (member.remindedStartTime === room.startTime) {
          skippedCount += 1
          continue
        }

        // 每房间独立记账：仅当本房间持有额度时才发送，绝不跨房间偷用其他车队的券
        const currentQuota = typeof member.notifyQuota === 'number' ? member.notifyQuota : 1
        if (currentQuota <= 0) {
          await db.collection('room_members').doc(member._id).update({
            data: { reminderEnabled: false, updatedAt: nowIso },
          })
          skippedCount += 1
          continue
        }

        const remainMin = Math.max(0, Math.round((startMs - nowMs) / 60000))
        let noteText = ''
        if (remainMin <= 1) {
          noteText = truncateThing('马上开黑，快上号 Ready！', 20)
        } else if (remainMin >= 60) {
          const hrs = Math.floor(remainMin / 60)
          const mins = remainMin % 60
          noteText =
            mins > 0
              ? truncateThing(`${hrs}小时${mins}分后开黑，提前准备`, 20)
              : truncateThing(`${hrs}小时后开黑，提前准备`, 20)
        } else {
          noteText = truncateThing(`${remainMin}分钟后开黑，快上号Ready`, 20)
        }

        try {
          await cloud.openapi.subscribeMessage.send({
            touser: member.openid,
            templateId: REMINDER_TEMPLATE_ID,
            page: `pages/room/index?id=${room._id}`,
            miniprogramState: MP_STATE,
            lang: 'zh_CN',
            data: {
              thing1: { value: titleText },
              time2: { value: timeText },
              thing4: { value: noteText },
            },
          })
          await db.collection('room_members').doc(member._id).update({
            data: {
              notifyQuota: Math.max(0, currentQuota - 1),
              reminderEnabled: false,
              remindedAt: nowIso,
              remindedStartTime: room.startTime,
              updatedAt: nowIso,
            },
          })
          sentCount += 1
        } catch (sendErr) {
          const errCode = sendErr && (sendErr.errCode || sendErr.errcode)
          // 43101：用户拒绝接收或额度已耗尽，清零本房间额度停止重试
          if (errCode === 43101) {
            await db.collection('room_members').doc(member._id).update({
              data: {
                notifyQuota: 0,
                reminderEnabled: false,
                remindedAt: nowIso,
                remindedStartTime: room.startTime,
                updatedAt: nowIso,
              },
            })
          } else {
            console.error('[sendReminders] send failed:', room._id, member.openid, sendErr)
          }
          failedCount += 1
        }
      }
    }

    return { ok: true, sentCount, skippedCount, failedCount }
  } catch (err) {
    console.error('[sendReminders] fatal:', err)
    return { ok: false, error: err && err.message ? err.message : '定时提醒执行失败' }
  }
}
