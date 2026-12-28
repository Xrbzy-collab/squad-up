const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const MIN_PLAYERS = 2
const MAX_PLAYERS = 20
const MAX_NOTE_LENGTH = 40
const MAX_MAYBE_NOTE_LENGTH = 20
const MAX_REMIND_BEFORE_MINUTES = 120
const REMINDER_TEMPLATE_ID = '52qabU2-9aYG6NMVW1utC9G7PlS2xJ_-4gQkUC0Ix4o'
const MP_STATE = process.env.MP_STATE || 'trial'

function pad2(n) {
  return n < 10 ? `0${n}` : String(n)
}

function truncateThing(text, maxLen = 20) {
  const s = String(text || '').trim()
  if (s.length <= maxLen) return s
  return `${s.slice(0, maxLen - 1)}…`
}

function formatWeChatTime(isoString) {
  const raw = new Date(isoString)
  if (Number.isNaN(raw.getTime())) return ''
  const bj = new Date(raw.getTime() + 8 * 60 * 60 * 1000)
  return `${bj.getUTCFullYear()}年${pad2(bj.getUTCMonth() + 1)}月${pad2(bj.getUTCDate())}日 ${pad2(
    bj.getUTCHours(),
  )}:${pad2(bj.getUTCMinutes())}`
}

async function getDocOrNull(reader, collectionName, docId) {
  try {
    const res = await reader.collection(collectionName).doc(docId).get()
    return res && res.data ? res.data : null
  } catch (err) {
    return null
  }
}

async function getUserSnapshot(openid) {
  const user = await getDocOrNull(db, 'users', openid)
  return {
    nickName: user && user.nickName ? String(user.nickName).trim() : '神秘玩家',
    avatarUrl: user && user.avatarUrl ? String(user.avatarUrl) : '',
  }
}

/**
 * 仅使用 transaction.collection().doc() 执行候补 FIFO 顺位提拔，符合 CloudBase 事务约束
 */
async function promoteWaitlistTx(tx, roomId, room, now) {
  const order = Array.isArray(room.waitlistOrder) ? [...room.waitlistOrder] : []
  let joinedCount = Number(room.joinedCount || 0)
  const maxPlayers = Number(room.maxPlayers || 5)
  const remaining = []
  let firstPromoted = null

  for (const waitOpenid of order) {
    const mId = `${roomId}_${waitOpenid}`
    const mDoc = await getDocOrNull(tx, 'room_members', mId)
    if (!mDoc || mDoc.state !== 'waitlist') {
      continue
    }
    if (joinedCount < maxPlayers) {
      await tx.collection('room_members').doc(mId).update({
        data: { state: 'joined', updatedAt: now },
      })
      joinedCount += 1
      if (!firstPromoted) firstPromoted = waitOpenid
    } else {
      remaining.push(waitOpenid)
    }
  }

  return {
    joinedCount,
    waitlistOrder: remaining,
    promotedOpenid: firstPromoted,
  }
}

async function fetchRoomMembers(roomId) {
  const res = await db.collection('room_members').where({ roomId }).limit(100).get()
  return res.data || []
}

async function generateUniqueRoomCode() {
  for (let i = 0; i < 8; i += 1) {
    const code = String(Math.floor(1000 + Math.random() * 9000))
    const existsRes = await db
      .collection('rooms')
      .where({
        roomCode: code,
        status: db.command.in(['open', 'checking']),
      })
      .limit(1)
      .get()
    if (!existsRes.data || existsRes.data.length === 0) {
      return code
    }
  }
  return String(Math.floor(1000 + Math.random() * 9000))
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const action = event && event.action

  if (!OPENID) {
    return { ok: false, error: '无法识别当前用户身份' }
  }

  try {
    if (action === 'createRoom') {
      const gameName = String(event.gameName || '').trim()
      if (!gameName) return { ok: false, error: '请选择或添加游戏' }
      const maxPlayers = Math.round(Number(event.maxPlayers || 5))
      if (maxPlayers < MIN_PLAYERS || maxPlayers > MAX_PLAYERS) {
        return { ok: false, error: `人数上限需在 ${MIN_PLAYERS}~${MAX_PLAYERS} 人之间` }
      }
      const isImmediate = Boolean(event.isImmediate)
      const now = new Date().toISOString()
      const startTime = isImmediate ? now : String(event.startTime || now)
      const note = String(event.note || '').trim().slice(0, MAX_NOTE_LENGTH)
      const userSnap = await getUserSnapshot(OPENID)
      const roomCode = await generateUniqueRoomCode()
      let squadId = String(event.squadId || '').trim()
      let squadName = ''

      if (squadId) {
        const [squadDoc, memberDoc] = await Promise.all([
          getDocOrNull(db, 'squads', squadId),
          getDocOrNull(db, 'squad_members', `${squadId}_${OPENID}`),
        ])
        if (!squadDoc || !memberDoc) {
          return { ok: false, error: '你不在所选的小队中，请重新选择' }
        }
        squadName = String(squadDoc.name || '')
      } else {
        squadId = ''
      }

      const roomData = {
        roomCode,
        squadId,
        squadName,
        hostOpenid: OPENID,
        hostName: userSnap.nickName,
        gameName,
        startTime,
        isImmediate,
        maxPlayers,
        note,
        status: 'open',
        readyCheckRound: 0,
        readyCheckAt: null,
        joinedCount: 1,
        waitlistOrder: [],
        createdAt: now,
        updatedAt: now,
      }

      const added = await db.collection('rooms').add({ data: roomData })
      const roomId = added._id
      const rawRemind = Math.round(Number(event.remindBeforeMinutes || 10))
      const remindBeforeMinutes = Math.min(
        MAX_REMIND_BEFORE_MINUTES,
        Math.max(1, Number.isFinite(rawRemind) ? rawRemind : 10),
      )
      const reminderEnabled = !isImmediate && Boolean(event.reminderEnabled)
      const notifyQuota = event.grantedQuota ? 1 : reminderEnabled ? 1 : 0
      const memberData = {
        roomId,
        openid: OPENID,
        nickName: userSnap.nickName,
        avatarUrl: userSnap.avatarUrl,
        state: 'joined',
        maybeNote: '',
        joinedAt: now,
        readyRound: 0,
        readyAt: null,
        reminderEnabled,
        remindBeforeMinutes,
        notifyQuota,
        remindedAt: null,
        remindedStartTime: null,
        updatedAt: now,
      }
      await db.collection('room_members').doc(`${roomId}_${OPENID}`).set({ data: memberData })

      return { ok: true, data: { _id: roomId, ...roomData } }
    }

    if (action === 'updateState') {
      const roomId = String(event.roomId || '')
      const targetState = String(event.state || '')
      if (!roomId) return { ok: false, error: '缺少房间 ID' }
      if (!['joined', 'maybe', 'declined', 'leave'].includes(targetState)) {
        return { ok: false, error: '无效的状态' }
      }
      const userSnap = await getUserSnapshot(OPENID)
      const now = new Date().toISOString()

      const result = await db.runTransaction(async (tx) => {
        const room = await getDocOrNull(tx, 'rooms', roomId)
        if (!room) throw new Error('房间不存在或已被删除')
        if (room.status === 'finished' || room.status === 'cancelled') {
          throw new Error('该车队已结束，无法修改状态')
        }

        const isHost = room.hostOpenid === OPENID
        if (isHost && (targetState === 'declined' || targetState === 'leave')) {
          throw new Error('房主请使用管理栏「结束」或「解散」车队')
        }

        const memberId = `${roomId}_${OPENID}`
        const existing = await getDocOrNull(tx, 'room_members', memberId)
        const prevState = existing ? existing.state : null
        let joinedCount = Number(room.joinedCount || 0)
        let waitlistOrder = Array.isArray(room.waitlistOrder) ? [...room.waitlistOrder] : []
        let finalState = targetState
        let promotedOpenid = null
        let resultMember = null

        if (targetState === 'leave') {
          if (existing) {
            await tx.collection('room_members').doc(memberId).remove()
            if (prevState === 'joined') {
              joinedCount = Math.max(0, joinedCount - 1)
              const promoted = await promoteWaitlistTx(
                tx,
                roomId,
                { ...room, joinedCount, waitlistOrder },
                now,
              )
              joinedCount = promoted.joinedCount
              waitlistOrder = promoted.waitlistOrder
              promotedOpenid = promoted.promotedOpenid
            } else if (prevState === 'waitlist') {
              waitlistOrder = waitlistOrder.filter((id) => id !== OPENID)
            }
          }
        } else if (targetState === 'joined') {
          if (existing && (prevState === 'joined' || prevState === 'waitlist')) {
            finalState = prevState
            resultMember = existing
          } else {
            const nextState = joinedCount < Number(room.maxPlayers || 5) ? 'joined' : 'waitlist'
            finalState = nextState
            const hasRemindInput = typeof event.reminderEnabled === 'boolean'
            const rawRemind = Math.round(
              Number(event.remindBeforeMinutes || (existing && existing.remindBeforeMinutes) || 10),
            )
            const remindBeforeMinutes = Math.min(
              MAX_REMIND_BEFORE_MINUTES,
              Math.max(1, Number.isFinite(rawRemind) ? rawRemind : 10),
            )
            const reminderEnabled = !room.isImmediate && hasRemindInput ? event.reminderEnabled : false
            const prevQuota = existing && typeof existing.notifyQuota === 'number' ? existing.notifyQuota : 0
            const notifyQuota = prevQuota + (event.grantedQuota ? 1 : 0)
            const docData = {
              roomId,
              openid: OPENID,
              nickName: userSnap.nickName,
              avatarUrl: userSnap.avatarUrl,
              state: nextState,
              maybeNote: '',
              joinedAt: now,
              readyRound: existing ? Number(existing.readyRound || 0) : 0,
              readyAt: existing ? existing.readyAt || null : null,
              reminderEnabled,
              remindBeforeMinutes,
              notifyQuota,
              remindedAt: null,
              remindedStartTime: null,
              updatedAt: now,
            }
            await tx.collection('room_members').doc(memberId).set({ data: docData })
            resultMember = { _id: memberId, ...docData }
            if (nextState === 'joined') {
              joinedCount += 1
            } else {
              waitlistOrder = [...waitlistOrder.filter((id) => id !== OPENID), OPENID]
            }
          }
        } else {
          // maybe / declined
          const maybeNote =
            targetState === 'maybe'
              ? String(event.maybeNote || '').trim().slice(0, MAX_MAYBE_NOTE_LENGTH)
              : ''
          const docData = {
            roomId,
            openid: OPENID,
            nickName: userSnap.nickName,
            avatarUrl: userSnap.avatarUrl,
            state: targetState,
            maybeNote,
            joinedAt: existing && existing.joinedAt ? existing.joinedAt : now,
            readyRound: existing ? Number(existing.readyRound || 0) : 0,
            readyAt: existing ? existing.readyAt || null : null,
            reminderEnabled: false,
            remindBeforeMinutes: existing && existing.remindBeforeMinutes ? Number(existing.remindBeforeMinutes) : 10,
            notifyQuota: existing && typeof existing.notifyQuota === 'number' ? existing.notifyQuota : 0,
            remindedAt: existing ? existing.remindedAt || null : null,
            remindedStartTime: existing ? existing.remindedStartTime || null : null,
            updatedAt: now,
          }
          await tx.collection('room_members').doc(memberId).set({ data: docData })
          resultMember = { _id: memberId, ...docData }

          if (prevState === 'joined') {
            joinedCount = Math.max(0, joinedCount - 1)
            const promoted = await promoteWaitlistTx(
              tx,
              roomId,
              { ...room, joinedCount, waitlistOrder },
              now,
            )
            joinedCount = promoted.joinedCount
            waitlistOrder = promoted.waitlistOrder
            promotedOpenid = promoted.promotedOpenid
          } else if (prevState === 'waitlist') {
            waitlistOrder = waitlistOrder.filter((id) => id !== OPENID)
          }
        }

        const roomPatch = {
          joinedCount,
          waitlistOrder,
          updatedAt: now,
        }
        await tx.collection('rooms').doc(roomId).update({ data: roomPatch })

        return {
          room: { ...room, ...roomPatch },
          member: resultMember,
          promotedOpenid,
          finalState,
        }
      })

      return { ok: true, data: result }
    }

    if (action === 'startReadyCheck') {
      const roomId = String(event.roomId || '')
      if (!roomId) return { ok: false, error: '缺少房间 ID' }
      const now = new Date().toISOString()

      const updatedRoom = await db.runTransaction(async (tx) => {
        const room = await getDocOrNull(tx, 'rooms', roomId)
        if (!room) throw new Error('房间不存在')
        if (room.hostOpenid !== OPENID) throw new Error('仅房主可以发起 Ready 点名')
        if (room.status !== 'open' && room.status !== 'checking') {
          throw new Error('该车队已结束，无法发起点名')
        }
        const nextRound = Number(room.readyCheckRound || 0) + 1
        const patch = {
          readyCheckRound: nextRound,
          status: 'checking',
          readyCheckAt: now,
          updatedAt: now,
        }
        await tx.collection('rooms').doc(roomId).update({ data: patch })

        const hostMemberId = `${roomId}_${OPENID}`
        const hostMember = await getDocOrNull(tx, 'room_members', hostMemberId)
        if (hostMember && hostMember.state === 'joined') {
          await tx.collection('room_members').doc(hostMemberId).update({
            data: { readyRound: nextRound, readyAt: now, updatedAt: now },
          })
        }
        return { ...room, ...patch }
      })

      const preMembers = await fetchRoomMembers(roomId)
      const titleText = updatedRoom.squadName
        ? truncateThing(`${updatedRoom.gameName} · ${updatedRoom.squadName}`, 20)
        : truncateThing(`${updatedRoom.gameName} 开黑车队`, 20)
      const timeText = formatWeChatTime(updatedRoom.isImmediate ? now : updatedRoom.startTime)
      const noteText = truncateThing('房主发起Ready点名，速来上号', 20)
      let notifiedCount = 0

      // 仅消耗本房间独立的 notifyQuota，绝不偷用队友在其他车队的订阅额度
      for (const m of preMembers) {
        if (m.state !== 'joined' || m.openid === OPENID) continue
        const quota = typeof m.notifyQuota === 'number' ? m.notifyQuota : 0
        if (quota <= 0) continue

        try {
          await cloud.openapi.subscribeMessage.send({
            touser: m.openid,
            templateId: REMINDER_TEMPLATE_ID,
            page: `pages/room/index?id=${roomId}`,
            miniprogramState: MP_STATE,
            lang: 'zh_CN',
            data: {
              thing1: { value: titleText },
              time2: { value: timeText },
              thing4: { value: noteText },
            },
          })
          await db.collection('room_members').doc(m._id).update({
            data: {
              notifyQuota: Math.max(0, quota - 1),
              reminderEnabled: false,
              remindedAt: now,
              remindedStartTime: updatedRoom.startTime,
              updatedAt: now,
            },
          })
          notifiedCount += 1
        } catch (sendErr) {
          const errCode = sendErr && (sendErr.errCode || sendErr.errcode)
          if (errCode === 43101) {
            await db.collection('room_members').doc(m._id).update({
              data: {
                notifyQuota: 0,
                reminderEnabled: false,
                remindedAt: now,
                remindedStartTime: updatedRoom.startTime,
                updatedAt: now,
              },
            })
          } else {
            console.error('[startReadyCheck] notify failed:', roomId, m.openid, sendErr)
          }
        }
      }

      const members = await fetchRoomMembers(roomId)
      return { ok: true, data: { room: updatedRoom, members, notifiedCount } }
    }

    if (action === 'confirmReady') {
      const roomId = String(event.roomId || '')
      if (!roomId) return { ok: false, error: '缺少房间 ID' }
      const now = new Date().toISOString()

      const updatedMember = await db.runTransaction(async (tx) => {
        const room = await getDocOrNull(tx, 'rooms', roomId)
        if (!room) throw new Error('房间不存在')
        if (room.status !== 'checking') throw new Error('当前未在 Ready 点名中')
        const memberId = `${roomId}_${OPENID}`
        const member = await getDocOrNull(tx, 'room_members', memberId)
        if (!member || member.state !== 'joined') {
          throw new Error('仅正式上车的成员可以确认 Ready')
        }
        const patch = {
          readyRound: Number(room.readyCheckRound || 0),
          readyAt: now,
          updatedAt: now,
        }
        await tx.collection('room_members').doc(memberId).update({ data: patch })
        await tx.collection('rooms').doc(roomId).update({ data: { updatedAt: now } })
        return { ...member, ...patch }
      })

      return { ok: true, data: updatedMember }
    }

    if (action === 'updateRoom') {
      const roomId = String(event.roomId || '')
      if (!roomId) return { ok: false, error: '缺少房间 ID' }
      const maxPlayers = Math.round(Number(event.maxPlayers || 5))
      if (maxPlayers < MIN_PLAYERS || maxPlayers > MAX_PLAYERS) {
        return { ok: false, error: `人数上限需在 ${MIN_PLAYERS}~${MAX_PLAYERS} 人之间` }
      }
      const isImmediate = Boolean(event.isImmediate)
      const now = new Date().toISOString()
      const startTime = isImmediate ? now : String(event.startTime || now)
      const note = String(event.note || '').trim().slice(0, MAX_NOTE_LENGTH)

      const updatedRoom = await db.runTransaction(async (tx) => {
        const room = await getDocOrNull(tx, 'rooms', roomId)
        if (!room) throw new Error('房间不存在')
        if (room.hostOpenid !== OPENID) throw new Error('仅房主可以修改车队信息')
        if (room.status === 'finished' || room.status === 'cancelled') {
          throw new Error('已结束的车队不能修改')
        }
        const currentJoined = Number(room.joinedCount || 0)
        if (maxPlayers < currentJoined) {
          throw new Error(`当前已有 ${currentJoined} 人上车，人数上限不能小于 ${currentJoined}`)
        }

        const promoted = await promoteWaitlistTx(
          tx,
          roomId,
          { ...room, maxPlayers, joinedCount: currentJoined },
          now,
        )
        const patch = {
          startTime,
          isImmediate,
          maxPlayers,
          note,
          joinedCount: promoted.joinedCount,
          waitlistOrder: promoted.waitlistOrder,
          updatedAt: now,
        }
        await tx.collection('rooms').doc(roomId).update({ data: patch })
        return { ...room, ...patch }
      })

      const members = await fetchRoomMembers(roomId)
      return { ok: true, data: { room: updatedRoom, members } }
    }

    if (action === 'updateReminder') {
      const roomId = String(event.roomId || '')
      if (!roomId) return { ok: false, error: '缺少房间 ID' }
      const room = await getDocOrNull(db, 'rooms', roomId)
      if (!room) return { ok: false, error: '房间不存在' }
      if (room.status === 'finished' || room.status === 'cancelled') {
        return { ok: false, error: '该车队已结束' }
      }
      if (room.isImmediate) {
        return { ok: false, error: '马上开的局无需定时提醒' }
      }
      const memberId = `${roomId}_${OPENID}`
      const member = await getDocOrNull(db, 'room_members', memberId)
      if (!member || (member.state !== 'joined' && member.state !== 'waitlist')) {
        return { ok: false, error: '请先上车或候补后再设置提醒' }
      }
      const rawRemind = Math.round(Number(event.remindBeforeMinutes || 10))
      const remindBeforeMinutes = Math.min(
        MAX_REMIND_BEFORE_MINUTES,
        Math.max(1, Number.isFinite(rawRemind) ? rawRemind : 10),
      )
      const reminderEnabled = Boolean(event.reminderEnabled)
      const now = new Date().toISOString()
      const prevQuota = typeof member.notifyQuota === 'number' ? member.notifyQuota : 0
      const patch = {
        reminderEnabled,
        remindBeforeMinutes,
        notifyQuota: prevQuota + (event.grantedQuota ? 1 : 0),
        updatedAt: now,
      }
      if (reminderEnabled) {
        patch.remindedAt = null
        patch.remindedStartTime = null
      }
      await db.collection('room_members').doc(memberId).update({ data: patch })
      return { ok: true, data: { ...member, ...patch } }
    }

    if (action === 'closeRoom') {
      const roomId = String(event.roomId || '')
      const status = String(event.status || '')
      if (!roomId) return { ok: false, error: '缺少房间 ID' }
      if (status !== 'finished' && status !== 'cancelled') {
        return { ok: false, error: '无效的结束状态' }
      }
      const now = new Date().toISOString()
      const room = await getDocOrNull(db, 'rooms', roomId)
      if (!room) return { ok: false, error: '房间不存在' }
      if (room.hostOpenid !== OPENID) return { ok: false, error: '仅房主可以结束或解散车队' }

      const patch = { status, updatedAt: now }
      await db.collection('rooms').doc(roomId).update({ data: patch })
      return { ok: true, data: { ...room, ...patch } }
    }

    return { ok: false, error: `未知操作：${action}` }
  } catch (err) {
    return {
      ok: false,
      error: err && err.message ? err.message : '操作失败，请稍后重试',
    }
  }
}
