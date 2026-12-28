const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const PRESET_NAMES = ['三角洲', 'LOL', '瓦']
const MIN_PLAYERS = 2
const MAX_PLAYERS = 20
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
    defaultGameName: '',
    defaultPlayers: 0,
    gameSizeOverrides: {},
    updatedAt: new Date().toISOString(),
  }
}

function getDefaultsFields(existing) {
  return {
    defaultGameName: existing && existing.defaultGameName ? String(existing.defaultGameName) : '',
    defaultPlayers: existing && existing.defaultPlayers ? Number(existing.defaultPlayers) : 0,
    gameSizeOverrides:
      existing && existing.gameSizeOverrides && typeof existing.gameSizeOverrides === 'object'
        ? { ...existing.gameSizeOverrides }
        : {},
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
      if (avatarUrl.length > 220000) {
        return { ok: false, error: '头像图片过大，请换一张小一点的图片' }
      }
      const now = new Date().toISOString()
      const existing = await getDocOrNull('users', OPENID)
      const nextDoc = {
        nickName,
        avatarUrl: avatarUrl || (existing ? existing.avatarUrl : ''),
        customGames: existing && Array.isArray(existing.customGames) ? existing.customGames : [],
        ...getDefaultsFields(existing),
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
        ...getDefaultsFields(existing),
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
      const removed = customGames.find((g) => g.id === gameId)
      const defaults = getDefaultsFields(existing)
      if (removed) {
        if (defaults.defaultGameName === removed.name) {
          defaults.defaultGameName = ''
          defaults.defaultPlayers = 0
        }
        if (defaults.gameSizeOverrides && removed.name in defaults.gameSizeOverrides) {
          delete defaults.gameSizeOverrides[removed.name]
        }
      }
      const now = new Date().toISOString()
      const nextDoc = {
        nickName: existing.nickName || '',
        avatarUrl: existing.avatarUrl || '',
        customGames: customGames.filter((g) => g.id !== gameId),
        ...defaults,
        updatedAt: now,
      }
      await db.collection('users').doc(OPENID).set({ data: nextDoc })
      return { ok: true, data: { _id: OPENID, ...nextDoc } }
    }

    if (action === 'setDefaults') {
      const defaultGameName = String(event.defaultGameName || '').trim().slice(0, MAX_GAME_NAME_LENGTH)
      if (!defaultGameName) {
        return { ok: false, error: '请先选择默认游戏' }
      }
      const rawPlayers = Math.round(Number(event.defaultPlayers || 5))
      const defaultPlayers = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, rawPlayers))
      const existing = (await getDocOrNull('users', OPENID)) || makeDefaultUser(OPENID)
      const defaults = getDefaultsFields(existing)
      const nextOverrides = {
        ...defaults.gameSizeOverrides,
        [defaultGameName]: defaultPlayers,
      }
      const now = new Date().toISOString()
      const nextDoc = {
        nickName: existing.nickName || '',
        avatarUrl: existing.avatarUrl || '',
        customGames: Array.isArray(existing.customGames) ? existing.customGames : [],
        defaultGameName,
        defaultPlayers,
        gameSizeOverrides: nextOverrides,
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
