import {
  MAX_GAME_NAME_LENGTH,
  MAX_MAYBE_NOTE_LENGTH,
  MAX_NICKNAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_PLAYERS,
  MAX_SQUAD_NAME_LENGTH,
  MIN_PLAYERS,
  PRESET_GAMES,
} from '@/config/app'
import type {
  AddCustomGameInput,
  CreateRoomInput,
  CustomGame,
  JoinSquadResult,
  Room,
  RoomDetail,
  RoomMember,
  RoomStatus,
  RoomWithMyState,
  SetUserDefaultsInput,
  Squad,
  SquadMember,
  StartReadyCheckResult,
  UpdateProfileInput,
  UpdateReminderInput,
  UpdateRoomInput,
  UpdateStateInput,
  UpdateStateResult,
  UserProfile,
} from '@/types/squad'

const STORAGE_KEY = 'ready_lema_mock_db_v2'
const MOCK_ME_OPENID = 'mock-me'

interface MockDatabase {
  users: Record<string, UserProfile>
  squads: Squad[]
  squadMembers: SquadMember[]
  rooms: Room[]
  members: RoomMember[]
  seq: number
}

type RoomListener = (detail: RoomDetail | null) => void

const roomListeners = new Map<string, Set<RoomListener>>()

function makeSeedDb(): MockDatabase {
  const now = new Date()
  const tonightAt = (hour: number, minute = 0) => {
    const d = new Date(now)
    d.setHours(hour, minute, 0, 0)
    if (d.getTime() < now.getTime() - 30 * 60 * 1000) {
      d.setDate(d.getDate() + 1)
    }
    return d.toISOString()
  }
  const minutesAgo = (min: number) => new Date(now.getTime() - min * 60 * 1000).toISOString()
  const yesterdayAt = (hour: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() - 1)
    d.setHours(hour, 0, 0, 0)
    return d.toISOString()
  }

  const me: UserProfile = {
    _id: MOCK_ME_OPENID,
    nickName: '我（演示玩家）',
    avatarUrl: '/static/logo.png',
    customGames: [
      {
        id: 'cg-cs2',
        name: 'CS2',
        defaultSize: 5,
        createdAt: minutesAgo(240),
      },
    ],
    updatedAt: minutesAgo(10),
  }

  const squads: Squad[] = [
    {
      _id: 'squad-demo-1',
      name: '猛攻小分队',
      inviteCode: '668899',
      ownerOpenid: MOCK_ME_OPENID,
      ownerName: me.nickName,
      memberCount: 5,
      createdAt: minutesAgo(600),
      updatedAt: minutesAgo(60),
    },
  ]

  const squadMembers: SquadMember[] = [
    {
      _id: `squad-demo-1_${MOCK_ME_OPENID}`,
      squadId: 'squad-demo-1',
      openid: MOCK_ME_OPENID,
      nickName: me.nickName,
      avatarUrl: me.avatarUrl,
      role: 'owner',
      joinedAt: minutesAgo(600),
    },
    {
      _id: 'squad-demo-1_mock-aze',
      squadId: 'squad-demo-1',
      openid: 'mock-aze',
      nickName: '阿泽',
      avatarUrl: '',
      role: 'member',
      joinedAt: minutesAgo(580),
    },
    {
      _id: 'squad-demo-1_mock-xiaokai',
      squadId: 'squad-demo-1',
      openid: 'mock-xiaokai',
      nickName: '小凯',
      avatarUrl: '',
      role: 'member',
      joinedAt: minutesAgo(560),
    },
    {
      _id: 'squad-demo-1_mock-laochen',
      squadId: 'squad-demo-1',
      openid: 'mock-laochen',
      nickName: '老陈',
      avatarUrl: '',
      role: 'member',
      joinedAt: minutesAgo(540),
    },
    {
      _id: 'squad-demo-1_mock-ahao',
      squadId: 'squad-demo-1',
      openid: 'mock-ahao',
      nickName: '阿豪',
      avatarUrl: '',
      role: 'member',
      joinedAt: minutesAgo(520),
    },
  ]

  const rooms: Room[] = [
    {
      _id: 'room-delta-1',
      roomCode: '2103',
      squadId: 'squad-demo-1',
      squadName: '猛攻小分队',
      hostOpenid: MOCK_ME_OPENID,
      hostName: me.nickName,
      gameName: '三角洲',
      startTime: tonightAt(21, 0),
      isImmediate: false,
      maxPlayers: 3,
      note: '机密摸金缺一个，稳健撤离不送装备',
      status: 'open',
      readyCheckRound: 0,
      readyCheckAt: null,
      joinedCount: 2,
      waitlistOrder: [],
      createdAt: minutesAgo(50),
      updatedAt: minutesAgo(12),
    },
    {
      _id: 'room-lol-1',
      roomCode: '5501',
      squadId: 'squad-demo-1',
      squadName: '猛攻小分队',
      hostOpenid: 'mock-aze',
      hostName: '阿泽',
      gameName: 'LOL',
      startTime: tonightAt(22, 0),
      isImmediate: false,
      maxPlayers: 5,
      note: '大乱斗连胜局，先到先得可候补',
      status: 'open',
      readyCheckRound: 0,
      readyCheckAt: null,
      joinedCount: 5,
      waitlistOrder: ['mock-dafei'],
      createdAt: minutesAgo(90),
      updatedAt: minutesAgo(5),
    },
    {
      _id: 'room-val-1',
      roomCode: '8848',
      squadId: 'squad-demo-1',
      squadName: '猛攻小分队',
      hostOpenid: 'mock-xiaokai',
      hostName: '小凯',
      gameName: '瓦',
      startTime: now.toISOString(),
      isImmediate: true,
      maxPlayers: 5,
      note: '排位冲分，缺烟位可补',
      status: 'checking',
      readyCheckRound: 1,
      readyCheckAt: minutesAgo(3),
      joinedCount: 3,
      waitlistOrder: [],
      createdAt: minutesAgo(30),
      updatedAt: minutesAgo(3),
    },
    {
      _id: 'room-history-1',
      roomCode: '1024',
      squadId: 'squad-demo-1',
      squadName: '猛攻小分队',
      hostOpenid: MOCK_ME_OPENID,
      hostName: me.nickName,
      gameName: '三角洲',
      startTime: yesterdayAt(21),
      isImmediate: false,
      maxPlayers: 3,
      note: '昨晚爽吃一把百万撤离',
      status: 'finished',
      readyCheckRound: 1,
      readyCheckAt: yesterdayAt(21),
      joinedCount: 3,
      waitlistOrder: [],
      createdAt: yesterdayAt(19),
      updatedAt: yesterdayAt(23),
    },
  ]

  const member = (
    roomId: string,
    openid: string,
    nickName: string,
    state: RoomMember['state'],
    joinedAgoMin: number,
    options?: { maybeNote?: string; readyRound?: number; readyAt?: string | null; avatarUrl?: string },
  ): RoomMember => ({
    _id: `${roomId}_${openid}`,
    roomId,
    openid,
    nickName,
    avatarUrl: options?.avatarUrl || '',
    state,
    maybeNote: options?.maybeNote || '',
    joinedAt: minutesAgo(joinedAgoMin),
    readyRound: options?.readyRound || 0,
    readyAt: options?.readyAt || null,
    updatedAt: minutesAgo(Math.max(1, joinedAgoMin - 1)),
  })

  const members: RoomMember[] = [
    // room-delta-1 (2/3 招人中)
    member('room-delta-1', MOCK_ME_OPENID, me.nickName, 'joined', 50, {
      avatarUrl: me.avatarUrl,
    }),
    member('room-delta-1', 'mock-aze', '阿泽', 'joined', 32),
    member('room-delta-1', 'mock-laochen', '老陈', 'maybe', 18, {
      maybeNote: '21:30 下班到家',
    }),
    member('room-delta-1', 'mock-ahao', '阿豪', 'declined', 12),

    // room-lol-1 (5/5 满员 + 候补 1)
    member('room-lol-1', 'mock-aze', '阿泽', 'joined', 90),
    member('room-lol-1', 'mock-xiaokai', '小凯', 'joined', 80),
    member('room-lol-1', MOCK_ME_OPENID, me.nickName, 'joined', 66, {
      avatarUrl: me.avatarUrl,
    }),
    member('room-lol-1', 'mock-laochen', '老陈', 'joined', 40),
    member('room-lol-1', 'mock-ahao', '阿豪', 'joined', 25),
    member('room-lol-1', 'mock-dafei', '大飞', 'waitlist', 10),

    // room-val-1 (Ready 点名中，我还没点 Ready)
    member('room-val-1', 'mock-xiaokai', '小凯', 'joined', 30, {
      readyRound: 1,
      readyAt: minutesAgo(3),
    }),
    member('room-val-1', 'mock-ahao', '阿豪', 'joined', 24, {
      readyRound: 1,
      readyAt: minutesAgo(2),
    }),
    member('room-val-1', MOCK_ME_OPENID, me.nickName, 'joined', 15, {
      avatarUrl: me.avatarUrl,
    }),
    member('room-val-1', 'mock-dafei', '大飞', 'maybe', 9, {
      maybeNote: '刚吃完饭，开一局就来',
    }),

    // room-history-1 (已结束)
    member('room-history-1', MOCK_ME_OPENID, me.nickName, 'joined', 1600, {
      readyRound: 1,
      readyAt: yesterdayAt(21),
      avatarUrl: me.avatarUrl,
    }),
    member('room-history-1', 'mock-aze', '阿泽', 'joined', 1590, {
      readyRound: 1,
      readyAt: yesterdayAt(21),
    }),
    member('room-history-1', 'mock-xiaokai', '小凯', 'joined', 1580, {
      readyRound: 1,
      readyAt: yesterdayAt(21),
    }),
  ]

  return {
    users: {
      [MOCK_ME_OPENID]: me,
    },
    squads,
    squadMembers,
    rooms,
    members,
    seq: 100,
  }
}

function loadDb(): MockDatabase {
  try {
    const raw = uni.getStorageSync(STORAGE_KEY)
    if (
      raw &&
      typeof raw === 'object' &&
      Array.isArray(raw.rooms) &&
      Array.isArray(raw.members) &&
      Array.isArray(raw.squads) &&
      Array.isArray(raw.squadMembers)
    ) {
      return raw as MockDatabase
    }
  } catch {
    // ignore storage read errors
  }
  const seed = makeSeedDb()
  saveDb(seed)
  return seed
}

function saveDb(db: MockDatabase) {
  try {
    uni.setStorageSync(STORAGE_KEY, db)
  } catch {
    // ignore storage write errors
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function getOrCreateMe(db: MockDatabase): UserProfile {
  let me = db.users[MOCK_ME_OPENID]
  if (!me) {
    me = {
      _id: MOCK_ME_OPENID,
      nickName: '我（演示玩家）',
      avatarUrl: '/static/logo.png',
      customGames: [],
      updatedAt: new Date().toISOString(),
    }
    db.users[MOCK_ME_OPENID] = me
    saveDb(db)
  }
  return me
}

function notifyRoom(db: MockDatabase, roomId: string) {
  const listeners = roomListeners.get(roomId)
  if (!listeners || listeners.size === 0) return
  const room = db.rooms.find((r) => r._id === roomId) || null
  const detail: RoomDetail | null = room
    ? {
        room: clone(room),
        members: clone(db.members.filter((m) => m.roomId === roomId)),
      }
    : null
  listeners.forEach((cb) => cb(detail))
}

function promoteWaitlist(db: MockDatabase, room: Room): string | null {
  let firstPromoted: string | null = null
  const remaining: string[] = []
  let changed = false

  for (const openid of room.waitlistOrder) {
    const member = db.members.find(
      (m) => m.roomId === room._id && m.openid === openid && m.state === 'waitlist',
    )
    if (!member) {
      changed = true
      continue
    }
    if (room.joinedCount < room.maxPlayers) {
      member.state = 'joined'
      member.updatedAt = new Date().toISOString()
      room.joinedCount += 1
      if (!firstPromoted) firstPromoted = openid
      changed = true
    } else {
      remaining.push(openid)
    }
  }

  if (changed) {
    room.waitlistOrder = remaining
  }
  return firstPromoted
}

function delay(ms = 80): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const mockService = {
  init(): void {
    loadDb()
  },

  async resetDemoData(): Promise<void> {
    const seed = makeSeedDb()
    saveDb(seed)
    roomListeners.forEach((_, roomId) => notifyRoom(seed, roomId))
  },

  async getCurrentUser(_force = false): Promise<UserProfile> {
    await delay(30)
    const db = loadDb()
    return clone(getOrCreateMe(db))
  },

  async updateProfile(input: UpdateProfileInput): Promise<UserProfile> {
    await delay(60)
    const nickName = input.nickName.trim().slice(0, MAX_NICKNAME_LENGTH)
    if (!nickName) {
      throw new Error('请输入昵称')
    }
    const db = loadDb()
    const me = getOrCreateMe(db)
    const now = new Date().toISOString()
    me.nickName = nickName
    me.avatarUrl = input.avatarUrl || me.avatarUrl
    me.updatedAt = now

    // 同步更新未结束房间里的本人快照
    const activeIds = new Set(
      db.rooms.filter((r) => r.status === 'open' || r.status === 'checking').map((r) => r._id),
    )
    for (const room of db.rooms) {
      if (activeIds.has(room._id) && room.hostOpenid === MOCK_ME_OPENID) {
        room.hostName = nickName
        room.updatedAt = now
      }
    }
    for (const m of db.members) {
      if (activeIds.has(m.roomId) && m.openid === MOCK_ME_OPENID) {
        m.nickName = nickName
        m.avatarUrl = me.avatarUrl
        m.updatedAt = now
      }
    }
    saveDb(db)
    activeIds.forEach((id) => notifyRoom(db, id))
    return clone(me)
  },

  async addCustomGame(input: AddCustomGameInput): Promise<UserProfile> {
    await delay(60)
    const name = input.name.trim().slice(0, MAX_GAME_NAME_LENGTH)
    if (!name) {
      throw new Error('请输入游戏名称')
    }
    const defaultSize = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.round(input.defaultSize)))
    const db = loadDb()
    const me = getOrCreateMe(db)
    const exists =
      PRESET_GAMES.some((g) => g.name.toLowerCase() === name.toLowerCase()) ||
      me.customGames.some((g) => g.name.toLowerCase() === name.toLowerCase())
    if (exists) {
      throw new Error(`「${name}」已在列表中`)
    }
    db.seq += 1
    const game: CustomGame = {
      id: `cg-${Date.now()}-${db.seq}`,
      name,
      defaultSize,
      createdAt: new Date().toISOString(),
    }
    me.customGames.push(game)
    me.updatedAt = new Date().toISOString()
    saveDb(db)
    return clone(me)
  },

  async removeCustomGame(gameId: string): Promise<UserProfile> {
    await delay(40)
    const db = loadDb()
    const me = getOrCreateMe(db)
    const removed = me.customGames.find((g) => g.id === gameId)
    me.customGames = me.customGames.filter((g) => g.id !== gameId)
    if (removed) {
      if (me.defaultGameName === removed.name) {
        me.defaultGameName = ''
        me.defaultPlayers = 0
      }
      if (me.gameSizeOverrides && removed.name in me.gameSizeOverrides) {
        const nextOverrides = { ...me.gameSizeOverrides }
        delete nextOverrides[removed.name]
        me.gameSizeOverrides = nextOverrides
      }
    }
    me.updatedAt = new Date().toISOString()
    saveDb(db)
    return clone(me)
  },

  async setUserDefaults(input: SetUserDefaultsInput): Promise<UserProfile> {
    await delay(40)
    const defaultGameName = input.defaultGameName.trim().slice(0, MAX_GAME_NAME_LENGTH)
    if (!defaultGameName) {
      throw new Error('请先选择默认游戏')
    }
    const defaultPlayers = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.round(input.defaultPlayers)))
    const db = loadDb()
    const me = getOrCreateMe(db)
    me.defaultGameName = defaultGameName
    me.defaultPlayers = defaultPlayers
    me.gameSizeOverrides = {
      ...(me.gameSizeOverrides || {}),
      [defaultGameName]: defaultPlayers,
    }
    me.updatedAt = new Date().toISOString()
    saveDb(db)
    return clone(me)
  },

  async listMySquads(): Promise<Squad[]> {
    await delay(40)
    const db = loadDb()
    const myIds = new Set(
      db.squadMembers.filter((m) => m.openid === MOCK_ME_OPENID).map((m) => m.squadId),
    )
    return db.squads
      .filter((s) => myIds.has(s._id))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map((s) => {
        const members = db.squadMembers
          .filter((m) => m.squadId === s._id)
          .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime())
        const mine = members.find((m) => m.openid === MOCK_ME_OPENID)
        return clone({
          ...s,
          memberCount: members.length,
          myRole: mine?.role || (s.ownerOpenid === MOCK_ME_OPENID ? 'owner' : 'member'),
          members,
        })
      })
  },

  async findSquadByCode(inviteCode: string): Promise<Squad | null> {
    await delay(40)
    const cleanCode = inviteCode.trim()
    if (!/^\d{6}$/.test(cleanCode)) return null
    const db = loadDb()
    const squad = db.squads.find((s) => s.inviteCode === cleanCode)
    if (!squad) return null
    return clone(squad)
  },

  async createSquad(name: string): Promise<Squad> {
    await delay(60)
    const cleanName = name.trim().slice(0, MAX_SQUAD_NAME_LENGTH)
    if (!cleanName) throw new Error('请输入小队名称')
    const db = loadDb()
    const me = getOrCreateMe(db)
    const now = new Date().toISOString()
    db.seq += 1
    const existingCodes = new Set(db.squads.map((s) => s.inviteCode))
    let inviteCode = String(Math.floor(100000 + Math.random() * 900000))
    for (let i = 0; i < 8 && existingCodes.has(inviteCode); i += 1) {
      inviteCode = String(Math.floor(100000 + Math.random() * 900000))
    }
    const squad: Squad = {
      _id: `squad-${Date.now()}-${db.seq}`,
      name: cleanName,
      inviteCode,
      ownerOpenid: me._id,
      ownerName: me.nickName,
      memberCount: 1,
      createdAt: now,
      updatedAt: now,
    }
    const ownerMember: SquadMember = {
      _id: `${squad._id}_${me._id}`,
      squadId: squad._id,
      openid: me._id,
      nickName: me.nickName,
      avatarUrl: me.avatarUrl,
      role: 'owner',
      joinedAt: now,
    }
    db.squads.push(squad)
    db.squadMembers.push(ownerMember)
    saveDb(db)
    return clone({ ...squad, myRole: 'owner', members: [ownerMember] })
  },

  async joinSquadByCode(inviteCode: string): Promise<JoinSquadResult> {
    await delay(60)
    const code = inviteCode.trim()
    if (!/^\d{6}$/.test(code)) throw new Error('请输入 6 位数字小队口令')
    const db = loadDb()
    const me = getOrCreateMe(db)
    const squad = db.squads.find((s) => s.inviteCode === code)
    if (!squad) throw new Error(`未找到口令为 ${code} 的小队`)
    const exists = db.squadMembers.find((m) => m.squadId === squad._id && m.openid === me._id)
    let alreadyMember = false
    if (exists) {
      alreadyMember = true
    } else {
      const now = new Date().toISOString()
      db.squadMembers.push({
        _id: `${squad._id}_${me._id}`,
        squadId: squad._id,
        openid: me._id,
        nickName: me.nickName,
        avatarUrl: me.avatarUrl,
        role: 'member',
        joinedAt: now,
      })
      squad.memberCount = db.squadMembers.filter((m) => m.squadId === squad._id).length
      squad.updatedAt = now
      saveDb(db)
    }
    const members = db.squadMembers.filter((m) => m.squadId === squad._id)
    const mine = members.find((m) => m.openid === me._id)
    return clone({
      squad: { ...squad, myRole: mine?.role || 'member', memberCount: members.length, members },
      alreadyMember,
    })
  },

  async leaveSquad(squadId: string): Promise<void> {
    await delay(50)
    const db = loadDb()
    const squad = db.squads.find((s) => s._id === squadId)
    if (!squad) throw new Error('小队不存在或已解散')
    if (squad.ownerOpenid === MOCK_ME_OPENID) throw new Error('队长不能直接退出，请使用解散小队')
    db.squadMembers = db.squadMembers.filter(
      (m) => !(m.squadId === squadId && m.openid === MOCK_ME_OPENID),
    )
    squad.memberCount = db.squadMembers.filter((m) => m.squadId === squadId).length
    squad.updatedAt = new Date().toISOString()
    saveDb(db)
  },

  async dissolveSquad(squadId: string): Promise<void> {
    await delay(50)
    const db = loadDb()
    const squad = db.squads.find((s) => s._id === squadId)
    if (!squad) throw new Error('小队不存在或已解散')
    if (squad.ownerOpenid !== MOCK_ME_OPENID) throw new Error('仅队长可以解散小队')
    db.squads = db.squads.filter((s) => s._id !== squadId)
    db.squadMembers = db.squadMembers.filter((m) => m.squadId !== squadId)
    saveDb(db)
  },

  async listMyRooms(squadId?: string): Promise<{ active: RoomWithMyState[]; history: RoomWithMyState[] }> {
    await delay(60)
    const db = loadDb()
    const myMemberMap = new Map<string, RoomMember>()
    for (const m of db.members) {
      if (m.openid === MOCK_ME_OPENID) {
        myMemberMap.set(m.roomId, m)
      }
    }
    const mySquadIds = new Set(
      db.squadMembers.filter((m) => m.openid === MOCK_ME_OPENID).map((m) => m.squadId),
    )

    const mine = squadId
      ? db.rooms.filter((r) => r.squadId === squadId)
      : db.rooms.filter(
          (r) =>
            r.hostOpenid === MOCK_ME_OPENID ||
            myMemberMap.has(r._id) ||
            (r.squadId && mySquadIds.has(r.squadId) && (r.status === 'open' || r.status === 'checking')),
        )
    const active: RoomWithMyState[] = []
    const history: RoomWithMyState[] = []

    for (const room of mine) {
      const entry: RoomWithMyState = {
        room: clone(room),
        myMember: myMemberMap.get(room._id) ? clone(myMemberMap.get(room._id)!) : null,
      }
      if (room.status === 'open' || room.status === 'checking') {
        active.push(entry)
      } else {
        history.push(entry)
      }
    }

    active.sort((a, b) => {
      if (a.room.isImmediate !== b.room.isImmediate) return a.room.isImmediate ? -1 : 1
      return new Date(a.room.startTime).getTime() - new Date(b.room.startTime).getTime()
    })
    history.sort((a, b) => new Date(b.room.updatedAt).getTime() - new Date(a.room.updatedAt).getTime())

    return { active, history: history.slice(0, 20) }
  },

  async getRoomDetail(roomId: string): Promise<RoomDetail | null> {
    await delay(40)
    const db = loadDb()
    const room = db.rooms.find((r) => r._id === roomId)
    if (!room) return null
    return {
      room: clone(room),
      members: clone(db.members.filter((m) => m.roomId === roomId)),
    }
  },

  async findRoomByCode(code: string): Promise<Room | null> {
    await delay(40)
    const cleanCode = code.trim()
    if (!/^\d{4}$/.test(cleanCode)) return null
    const db = loadDb()
    const matches = db.rooms
      .filter((r) => r.roomCode === cleanCode)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    if (matches.length === 0) return null
    const active = matches.find((r) => r.status === 'open' || r.status === 'checking')
    return clone(active || matches[0])
  },

  watchRoom(
    roomId: string,
    onChange: (detail: RoomDetail | null) => void,
    _onError?: (err: unknown) => void,
  ): () => void {
    let set = roomListeners.get(roomId)
    if (!set) {
      set = new Set()
      roomListeners.set(roomId, set)
    }
    set.add(onChange)
    return () => {
      const target = roomListeners.get(roomId)
      if (!target) return
      target.delete(onChange)
      if (target.size === 0) roomListeners.delete(roomId)
    }
  },

  async createRoom(input: CreateRoomInput): Promise<Room> {
    await delay(80)
    const gameName = input.gameName.trim()
    if (!gameName) throw new Error('请选择或添加游戏')
    const maxPlayers = Math.round(input.maxPlayers)
    if (maxPlayers < MIN_PLAYERS || maxPlayers > MAX_PLAYERS) {
      throw new Error(`人数上限需在 ${MIN_PLAYERS}~${MAX_PLAYERS} 人之间`)
    }

    const db = loadDb()
    const me = getOrCreateMe(db)
    const now = new Date().toISOString()
    db.seq += 1
    const roomId = `room-${Date.now()}-${db.seq}`
    const activeCodes = new Set(
      db.rooms
        .filter((r) => r.status === 'open' || r.status === 'checking')
        .map((r) => r.roomCode),
    )
    let roomCode = String(Math.floor(1000 + Math.random() * 9000))
    for (let i = 0; i < 8 && activeCodes.has(roomCode); i += 1) {
      roomCode = String(Math.floor(1000 + Math.random() * 9000))
    }

    let squadId = (input.squadId || '').trim()
    let squadName = ''
    if (squadId) {
      const squad = db.squads.find((s) => s._id === squadId)
      const isMember = db.squadMembers.some(
        (m) => m.squadId === squadId && m.openid === me._id,
      )
      if (!squad || !isMember) {
        throw new Error('你不在所选的小队中，请重新选择')
      }
      squadName = squad.name
    } else {
      squadId = ''
    }

    const room: Room = {
      _id: roomId,
      roomCode,
      squadId,
      squadName,
      hostOpenid: me._id,
      hostName: me.nickName,
      gameName,
      startTime: input.isImmediate ? now : input.startTime,
      isImmediate: input.isImmediate,
      maxPlayers,
      note: input.note.trim().slice(0, MAX_NOTE_LENGTH),
      status: 'open',
      readyCheckRound: 0,
      readyCheckAt: null,
      joinedCount: 1,
      waitlistOrder: [],
      createdAt: now,
      updatedAt: now,
    }

    const hostMember: RoomMember = {
      _id: `${roomId}_${me._id}`,
      roomId,
      openid: me._id,
      nickName: me.nickName,
      avatarUrl: me.avatarUrl,
      state: 'joined',
      maybeNote: '',
      joinedAt: now,
      readyRound: 0,
      readyAt: null,
      reminderEnabled: !input.isImmediate && Boolean(input.reminderEnabled),
      remindBeforeMinutes: input.remindBeforeMinutes || 10,
      notifyQuota: input.grantedQuota ? 1 : input.reminderEnabled ? 1 : 0,
      remindedAt: null,
      updatedAt: now,
    }

    db.rooms.unshift(room)
    db.members.push(hostMember)
    saveDb(db)
    return clone(room)
  },

  async updateState(input: UpdateStateInput): Promise<UpdateStateResult> {
    await delay(70)
    const db = loadDb()
    const me = getOrCreateMe(db)
    const room = db.rooms.find((r) => r._id === input.roomId)
    if (!room) throw new Error('房间不存在或已被删除')
    if (room.status === 'finished' || room.status === 'cancelled') {
      throw new Error('该车队已结束，无法修改状态')
    }

    const now = new Date().toISOString()
    const isHost = room.hostOpenid === me._id
    const idx = db.members.findIndex((m) => m.roomId === room._id && m.openid === me._id)
    const existing = idx >= 0 ? db.members[idx] : null
    const prevState = existing?.state || null
    let promotedOpenid: string | null = null
    let finalState = input.state
    let resultMember: RoomMember | null = null

    if (isHost && (input.state === 'declined' || input.state === 'leave')) {
      throw new Error('房主请使用下方「结束」或「解散」管理车队')
    }

    if (input.state === 'leave') {
      if (existing) {
        db.members.splice(idx, 1)
        if (prevState === 'joined') {
          room.joinedCount = Math.max(0, room.joinedCount - 1)
          promotedOpenid = promoteWaitlist(db, room)
        } else if (prevState === 'waitlist') {
          room.waitlistOrder = room.waitlistOrder.filter((id) => id !== me._id)
        }
      }
      resultMember = null
    } else if (input.state === 'joined') {
      if (existing && (prevState === 'joined' || prevState === 'waitlist')) {
        finalState = prevState
        resultMember = existing
      } else {
        const nextState = room.joinedCount < room.maxPlayers ? 'joined' : 'waitlist'
        finalState = nextState
        if (existing) {
          existing.state = nextState
          existing.maybeNote = ''
          existing.nickName = me.nickName
          existing.avatarUrl = me.avatarUrl
          existing.joinedAt = now
          if (typeof input.reminderEnabled === 'boolean') {
            existing.reminderEnabled = !room.isImmediate && input.reminderEnabled
          }
          if (input.remindBeforeMinutes) {
            existing.remindBeforeMinutes = Math.min(120, Math.max(1, Math.round(input.remindBeforeMinutes)))
          }
          if (input.grantedQuota) {
            existing.notifyQuota = (existing.notifyQuota || 0) + 1
          }
          existing.remindedAt = null
          existing.updatedAt = now
          resultMember = existing
        } else {
          const created: RoomMember = {
            _id: `${room._id}_${me._id}`,
            roomId: room._id,
            openid: me._id,
            nickName: me.nickName,
            avatarUrl: me.avatarUrl,
            state: nextState,
            maybeNote: '',
            joinedAt: now,
            readyRound: 0,
            readyAt: null,
            reminderEnabled: !room.isImmediate && Boolean(input.reminderEnabled),
            remindBeforeMinutes: input.remindBeforeMinutes || 10,
            notifyQuota: input.grantedQuota ? 1 : 0,
            remindedAt: null,
            updatedAt: now,
          }
          db.members.push(created)
          resultMember = created
        }
        if (nextState === 'joined') {
          room.joinedCount += 1
        } else {
          room.waitlistOrder = [...room.waitlistOrder.filter((id) => id !== me._id), me._id]
        }
      }
    } else {
      // maybe or declined
      const maybeNote =
        input.state === 'maybe' ? (input.maybeNote || '').trim().slice(0, MAX_MAYBE_NOTE_LENGTH) : ''
      if (existing) {
        existing.state = input.state
        existing.maybeNote = maybeNote
        existing.nickName = me.nickName
        existing.avatarUrl = me.avatarUrl
        existing.reminderEnabled = false
        existing.updatedAt = now
        resultMember = existing
      } else {
        const created: RoomMember = {
          _id: `${room._id}_${me._id}`,
          roomId: room._id,
          openid: me._id,
          nickName: me.nickName,
          avatarUrl: me.avatarUrl,
          state: input.state,
          maybeNote,
          joinedAt: now,
          readyRound: 0,
          readyAt: null,
          updatedAt: now,
        }
        db.members.push(created)
        resultMember = created
      }
      if (prevState === 'joined') {
        room.joinedCount = Math.max(0, room.joinedCount - 1)
        promotedOpenid = promoteWaitlist(db, room)
      } else if (prevState === 'waitlist') {
        room.waitlistOrder = room.waitlistOrder.filter((id) => id !== me._id)
      }
    }

    room.updatedAt = now
    saveDb(db)
    notifyRoom(db, room._id)

    return {
      room: clone(room),
      member: resultMember ? clone(resultMember) : null,
      promotedOpenid,
      finalState,
    }
  },

  async startReadyCheck(roomId: string): Promise<StartReadyCheckResult> {
    await delay(70)
    const db = loadDb()
    const room = db.rooms.find((r) => r._id === roomId)
    if (!room) throw new Error('房间不存在')
    if (room.hostOpenid !== MOCK_ME_OPENID) throw new Error('仅房主可以发起 Ready 点名')
    if (room.status !== 'open' && room.status !== 'checking') {
      throw new Error('该车队已结束，无法发起点名')
    }
    const now = new Date().toISOString()
    room.readyCheckRound += 1
    room.status = 'checking'
    room.readyCheckAt = now
    room.updatedAt = now

    const hostMember = db.members.find(
      (m) => m.roomId === roomId && m.openid === MOCK_ME_OPENID && m.state === 'joined',
    )
    if (hostMember) {
      hostMember.readyRound = room.readyCheckRound
      hostMember.readyAt = now
      hostMember.updatedAt = now
    }

    let notifiedCount = 0
    for (const m of db.members) {
      if (m.roomId !== roomId || m.state !== 'joined' || m.openid === MOCK_ME_OPENID) continue
      const quota = typeof m.notifyQuota === 'number' ? m.notifyQuota : 0
      if (quota <= 0) continue
      m.notifyQuota = Math.max(0, quota - 1)
      m.reminderEnabled = false
      m.remindedAt = now
      m.updatedAt = now
      notifiedCount += 1
    }

    saveDb(db)
    notifyRoom(db, roomId)
    return {
      room: clone(room),
      members: clone(db.members.filter((m) => m.roomId === roomId)),
      notifiedCount,
    }
  },

  async confirmReady(roomId: string): Promise<RoomMember> {
    await delay(60)
    const db = loadDb()
    const room = db.rooms.find((r) => r._id === roomId)
    if (!room) throw new Error('房间不存在')
    if (room.status !== 'checking') throw new Error('当前未在 Ready 点名中')
    const member = db.members.find(
      (m) => m.roomId === roomId && m.openid === MOCK_ME_OPENID && m.state === 'joined',
    )
    if (!member) throw new Error('仅正式上车的成员可以确认 Ready')
    const now = new Date().toISOString()
    member.readyRound = room.readyCheckRound
    member.readyAt = now
    member.updatedAt = now
    room.updatedAt = now
    saveDb(db)
    notifyRoom(db, roomId)
    return clone(member)
  },

  async updateRoom(input: UpdateRoomInput): Promise<RoomDetail> {
    await delay(70)
    const db = loadDb()
    const room = db.rooms.find((r) => r._id === input.roomId)
    if (!room) throw new Error('房间不存在')
    if (room.hostOpenid !== MOCK_ME_OPENID) throw new Error('仅房主可以修改车队信息')
    if (room.status === 'finished' || room.status === 'cancelled') {
      throw new Error('已结束的车队不能修改')
    }
    const maxPlayers = Math.round(input.maxPlayers)
    if (maxPlayers < MIN_PLAYERS || maxPlayers > MAX_PLAYERS) {
      throw new Error(`人数上限需在 ${MIN_PLAYERS}~${MAX_PLAYERS} 人之间`)
    }
    if (maxPlayers < room.joinedCount) {
      throw new Error(`当前已有 ${room.joinedCount} 人上车，人数上限不能小于 ${room.joinedCount}`)
    }

    const now = new Date().toISOString()
    room.startTime = input.isImmediate ? now : input.startTime
    room.isImmediate = input.isImmediate
    room.maxPlayers = maxPlayers
    room.note = input.note.trim().slice(0, MAX_NOTE_LENGTH)
    promoteWaitlist(db, room)
    room.updatedAt = now
    saveDb(db)
    notifyRoom(db, room._id)

    return {
      room: clone(room),
      members: clone(db.members.filter((m) => m.roomId === room._id)),
    }
  },

  async updateReminder(input: UpdateReminderInput): Promise<RoomMember> {
    await delay(50)
    const db = loadDb()
    const room = db.rooms.find((r) => r._id === input.roomId)
    if (!room) throw new Error('房间不存在')
    if (room.isImmediate) throw new Error('马上开的局无需定时提醒')
    const member = db.members.find(
      (m) => m.roomId === input.roomId && m.openid === MOCK_ME_OPENID,
    )
    if (!member || (member.state !== 'joined' && member.state !== 'waitlist')) {
      throw new Error('请先上车或候补后再设置提醒')
    }
    member.reminderEnabled = Boolean(input.reminderEnabled)
    member.remindBeforeMinutes = Math.min(120, Math.max(1, Math.round(input.remindBeforeMinutes || 10)))
    if (input.grantedQuota) {
      member.notifyQuota = (member.notifyQuota || 0) + 1
    }
    if (member.reminderEnabled) {
      member.remindedAt = null
    }
    member.updatedAt = new Date().toISOString()
    saveDb(db)
    notifyRoom(db, input.roomId)
    return clone(member)
  },

  async closeRoom(roomId: string, status: Extract<RoomStatus, 'finished' | 'cancelled'>): Promise<Room> {
    await delay(60)
    const db = loadDb()
    const room = db.rooms.find((r) => r._id === roomId)
    if (!room) throw new Error('房间不存在')
    if (room.hostOpenid !== MOCK_ME_OPENID) throw new Error('仅房主可以结束或解散车队')
    room.status = status
    room.updatedAt = new Date().toISOString()
    saveDb(db)
    notifyRoom(db, roomId)
    return clone(room)
  },
}
