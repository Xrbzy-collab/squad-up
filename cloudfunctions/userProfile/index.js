const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const PRESET_NAMES = ['三角洲', 'LOL', '瓦']
const MIN_PLAYERS = 2
const MAX_PLAYERS = 5
const MAX_GAME_NAME_LENGTH = 12
const MAX_NICKNAME_LENGTH = 16

async function getDocOrNull(collectionName, docId) {
  try {
    const res = await db.collection(collectionName).doc(docId).get()
    return res && res.data ? res.data : null
  } catch (err) {
    return null
  }
}

function makeDefaultUser(openid) {
  return {
    _id: openid,
    nickName: '',
    avatarUrl: '',
    customGames: [],
    updatedAt: new Date().toISOString(),
  }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const action = event && event.action

  if (!OPENID) {
    return { ok: false, error: '无法识别当前用户身份' }
  }

  try {
    if (action === 'get') {
      const existing = await getDocOrNull('users', OPENID)
      return { ok: true, data: existing || makeDefaultUser(OPENID) }
    }

    if (action === 'update') {
      const nickName = String(event.nickName || '').trim().slice(0, MAX_NICKNAME_LENGTH)
      if (!nickName) {
        return { ok: false, error: '请输入昵称' }
      }
      const avatarUrl = String(event.avatarUrl || '')
      const now = new Date().toISOString()
      const existing = await getDocOrNull('users', OPENID)
      const nextDoc = {
        nickName,
        avatarUrl: avatarUrl || (existing ? existing.avatarUrl : ''),
        customGames: existing && Array.isArray(existing.customGames) ? existing.customGames : [],
        updatedAt: now,
      }
      await db.collection('users').doc(OPENID).set({ data: nextDoc })

      // 同步更新未结束车队中的本人快照
      const activeRoomsRes = await db
        .collection('rooms')
        .where({ status: db.command.in(['open', 'checking']) })
        .get()
      const activeRooms = activeRoomsRes.data || []
      const activeIds = activeRooms.map((r) => r._id)

      const tasks = []
      for (const room of activeRooms) {
        if (room.hostOpenid === OPENID) {
          tasks.push(
            db.collection('rooms').doc(room._id).update({
              data: { hostName: nickName, updatedAt: now },
            }),
          )
        }
      }
      if (activeIds.length > 0) {
        tasks.push(
          db
            .collection('room_members')
            .where({
              openid: OPENID,
              roomId: db.command.in(activeIds),
            })
            .update({
              data: { nickName, avatarUrl: nextDoc.avatarUrl, updatedAt: now },
            }),
        )
      }
      await Promise.all(tasks)

      // 同步更新固定小队里的本人快照（集合未创建时忽略，避免影响老环境）
      try {
        await Promise.all([
          db.collection('squads').where({ ownerOpenid: OPENID }).update({
            data: { ownerName: nickName, updatedAt: now },
          }),
          db.collection('squad_members').where({ openid: OPENID }).update({
            data: { nickName, avatarUrl: nextDoc.avatarUrl },
          }),
        ])
      } catch (syncErr) {
        // ignore if squad collections are not created yet
      }

      return { ok: true, data: { _id: OPENID, ...nextDoc } }
    }

    if (action === 'addCustomGame') {
      const name = String(event.name || '').trim().slice(0, MAX_GAME_NAME_LENGTH)
      if (!name) {
        return { ok: false, error: '请输入游戏名称' }
      }
      const rawSize = Math.round(Number(event.defaultSize || 5))
      const defaultSize = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, rawSize))
      const existing = (await getDocOrNull('users', OPENID)) || makeDefaultUser(OPENID)
      const customGames = Array.isArray(existing.customGames) ? existing.customGames : []

      const lowerName = name.toLowerCase()
      const duplicated =
        PRESET_NAMES.some((n) => n.toLowerCase() === lowerName) ||
        customGames.some((g) => String(g.name || '').toLowerCase() === lowerName)
      if (duplicated) {
        return { ok: false, error: `「${name}」已在列表中` }
      }

      const now = new Date().toISOString()
      const newGame = {
        id: `cg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name,
        defaultSize,
        createdAt: now,
      }
      const nextDoc = {
        nickName: existing.nickName || '',
        avatarUrl: existing.avatarUrl || '',
        customGames: [...customGames, newGame],
        updatedAt: now,
      }
      await db.collection('users').doc(OPENID).set({ data: nextDoc })
      return { ok: true, data: { _id: OPENID, ...nextDoc } }
    }

    if (action === 'removeCustomGame') {
      const gameId = String(event.gameId || '')
      if (!gameId) {
        return { ok: false, error: '缺少游戏标识' }
      }
      const existing = (await getDocOrNull('users', OPENID)) || makeDefaultUser(OPENID)
      const customGames = Array.isArray(existing.customGames) ? existing.customGames : []
      const now = new Date().toISOString()
      const nextDoc = {
        nickName: existing.nickName || '',
        avatarUrl: existing.avatarUrl || '',
        customGames: customGames.filter((g) => g.id !== gameId),
        updatedAt: now,
      }
      await db.collection('users').doc(OPENID).set({ data: nextDoc })
      return { ok: true, data: { _id: OPENID, ...nextDoc } }
    }

    return { ok: false, error: `未知操作：${action}` }
  } catch (err) {
    return {
      ok: false,
      error: err && err.message ? err.message : '服务器开小差了，请稍后重试',
    }
  }
}
