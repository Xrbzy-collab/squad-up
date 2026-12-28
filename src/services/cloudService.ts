import { CLOUD_ENV_ID } from '@/config/app'
import type {
  AddCustomGameInput,
  CreateRoomInput,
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

let inited = false
let cachedUser: UserProfile | null = null

function getCloud() {
  if (typeof wx === 'undefined' || !wx?.cloud) {
    throw new Error('当前环境不支持微信云开发，请在微信开发者工具中运行或开启演示模式')
  }
  return wx.cloud
}

function ensureInit() {
  if (inited) return
  const cloud = getCloud()
  cloud.init({
    env: CLOUD_ENV_ID || undefined,
    traceUser: true,
  })
  inited = true
}

function normalizeDate(val: unknown): string {
  if (!val) return new Date().toISOString()
  if (typeof val === 'string') return val
  if (val instanceof Date) return val.toISOString()
  return String(val)
}

function normalizeRoom(raw: Record<string, any>): Room {
  return {
    _id: String(raw._id || ''),
    roomCode: String(raw.roomCode || ''),
    squadId: String(raw.squadId || ''),
    squadName: String(raw.squadName || ''),
    hostOpenid: String(raw.hostOpenid || ''),
    hostName: String(raw.hostName || ''),
    gameName: String(raw.gameName || ''),
    startTime: normalizeDate(raw.startTime),
    isImmediate: Boolean(raw.isImmediate),
    maxPlayers: Number(raw.maxPlayers || 5),
    note: String(raw.note || ''),
    status: raw.status as RoomStatus,
    readyCheckRound: Number(raw.readyCheckRound || 0),
    readyCheckAt: raw.readyCheckAt ? normalizeDate(raw.readyCheckAt) : null,
    joinedCount: Number(raw.joinedCount || 0),
    waitlistOrder: Array.isArray(raw.waitlistOrder) ? raw.waitlistOrder.map(String) : [],
    createdAt: normalizeDate(raw.createdAt),
    updatedAt: normalizeDate(raw.updatedAt),
  }
}

function normalizeMember(raw: Record<string, any>): RoomMember {
  return {
    _id: String(raw._id || ''),
    roomId: String(raw.roomId || ''),
    openid: String(raw.openid || ''),
    nickName: String(raw.nickName || ''),
    avatarUrl: String(raw.avatarUrl || ''),
    state: raw.state,
    maybeNote: String(raw.maybeNote || ''),
    joinedAt: normalizeDate(raw.joinedAt),
    readyRound: Number(raw.readyRound || 0),
    readyAt: raw.readyAt ? normalizeDate(raw.readyAt) : null,
    reminderEnabled: Boolean(raw.reminderEnabled),
    remindBeforeMinutes: Number(raw.remindBeforeMinutes || 10),
    notifyQuota: Number(raw.notifyQuota || 0),
    remindedAt: raw.remindedAt ? normalizeDate(raw.remindedAt) : null,
    updatedAt: normalizeDate(raw.updatedAt),
  }
}

function normalizeSquadMember(raw: Record<string, any>): SquadMember {
  return {
    _id: String(raw._id || ''),
    squadId: String(raw.squadId || ''),
    openid: String(raw.openid || ''),
    nickName: String(raw.nickName || ''),
    avatarUrl: String(raw.avatarUrl || ''),
    role: raw.role === 'owner' ? 'owner' : 'member',
    joinedAt: normalizeDate(raw.joinedAt),
  }
}

function normalizeSquad(raw: Record<string, any>): Squad {
  return {
    _id: String(raw._id || ''),
    name: String(raw.name || ''),
    inviteCode: String(raw.inviteCode || ''),
    ownerOpenid: String(raw.ownerOpenid || ''),
    ownerName: String(raw.ownerName || ''),
    memberCount: Number(raw.memberCount || 0),
    createdAt: normalizeDate(raw.createdAt),
    updatedAt: normalizeDate(raw.updatedAt),
    myRole: raw.myRole === 'owner' ? 'owner' : 'member',
    members: Array.isArray(raw.members) ? raw.members.map(normalizeSquadMember) : [],
  }
}

async function callFn<T>(
  name: 'userProfile' | 'roomAction' | 'squadAction',
  data: Record<string, unknown>,
): Promise<T> {
  ensureInit()
  const res = await getCloud().callFunction({ name, data })
  const payload = res?.result as { ok?: boolean; data?: T; error?: string } | undefined
  if (!payload || payload.ok === false) {
    throw new Error(payload?.error || '云函数调用失败，请稍后重试')
  }
  return payload.data as T
}

function compressImage(src: string, quality: number, compressedWidth: number): Promise<string> {
  return new Promise((resolve) => {
    if (typeof uni === 'undefined' || typeof uni.compressImage !== 'function') {
      resolve(src)
      return
    }
    try {
      uni.compressImage({
        src,
        quality,
        compressedWidth,
        success(res) {
          resolve(res?.tempFilePath || src)
        },
        fail() {
          resolve(src)
        },
      } as Parameters<typeof uni.compressImage>[0])
    } catch {
      resolve(src)
    }
  })
}

function readFileAsBase64(filePath: string): string {
  const fs = uni.getFileSystemManager()
  const raw = fs.readFileSync(filePath, 'base64') as string | ArrayBuffer
  if (typeof raw === 'string') return raw
  throw new Error('头像读取失败，请重试')
}

async function avatarToCompressedDataUri(avatarUrl: string): Promise<string> {
  let filePath = await compressImage(avatarUrl, 45, 160)
  let base64 = readFileAsBase64(filePath)
  let isPng = filePath === avatarUrl && /\.png$/i.test(avatarUrl)

  if (base64.length > 140000) {
    filePath = await compressImage(avatarUrl, 25, 120)
    base64 = readFileAsBase64(filePath)
    isPng = filePath === avatarUrl && /\.png$/i.test(avatarUrl)
  }

  if (base64.length > 200000) {
    throw new Error('头像图片过大，请换一张小一点的图片')
  }

  const mime = isPng ? 'image/png' : 'image/jpeg'
  return `data:${mime};base64,${base64}`
}

async function uploadAvatarIfNeeded(avatarUrl: string, openid: string): Promise<string> {
  if (!avatarUrl) return ''
  if (avatarUrl.startsWith('data:image/')) return avatarUrl
  const isTemp =
    avatarUrl.startsWith('wxfile://') ||
    avatarUrl.startsWith('http://tmp/') ||
    avatarUrl.startsWith('https://tmp/')
  if (!isTemp) return avatarUrl
  ensureInit()
  const extMatch = avatarUrl.match(/\.(png|jpg|jpeg|webp)$/i)
  const ext = extMatch ? extMatch[1].toLowerCase() : 'png'
  const cloudPath = `avatars/${openid}-${Date.now()}.${ext}`
  try {
    const uploaded = await getCloud().uploadFile({
      cloudPath,
      filePath: avatarUrl,
    })
    return uploaded.fileID
  } catch (err) {
    console.warn('[cloudService] uploadFile failed, fallback to compressed data URI:', err)
    return avatarToCompressedDataUri(avatarUrl)
  }
}

export const cloudService = {
  init(): void {
    try {
      ensureInit()
    } catch {
      // ignore in non-WeChat environments
    }
  },

  async resetDemoData(): Promise<void> {
    throw new Error('云端模式不支持重置演示数据')
  },

  async getCurrentUser(force = false): Promise<UserProfile> {
    if (cachedUser && !force) {
      return cachedUser
    }
    const profile = await callFn<UserProfile>('userProfile', { action: 'get' })
    cachedUser = profile
    return profile
  },

  async updateProfile(input: UpdateProfileInput): Promise<UserProfile> {
    const current = await this.getCurrentUser()
    const avatarUrl = await uploadAvatarIfNeeded(input.avatarUrl, current._id)
    const updated = await callFn<UserProfile>('userProfile', {
      action: 'update',
      nickName: input.nickName,
      avatarUrl,
    })
    cachedUser = updated
    return updated
  },

  async addCustomGame(input: AddCustomGameInput): Promise<UserProfile> {
    const updated = await callFn<UserProfile>('userProfile', {
      action: 'addCustomGame',
      name: input.name,
      defaultSize: input.defaultSize,
    })
    cachedUser = updated
    return updated
  },

  async removeCustomGame(gameId: string): Promise<UserProfile> {
    const updated = await callFn<UserProfile>('userProfile', {
      action: 'removeCustomGame',
      gameId,
    })
    cachedUser = updated
    return updated
  },

  async setUserDefaults(input: SetUserDefaultsInput): Promise<UserProfile> {
    const updated = await callFn<UserProfile>('userProfile', {
      action: 'setDefaults',
      defaultGameName: input.defaultGameName,
      defaultPlayers: input.defaultPlayers,
    })
    cachedUser = updated
    return updated
  },

  async listMySquads(): Promise<Squad[]> {
    try {
      const list = await callFn<Record<string, any>[]>('squadAction', { action: 'listMySquads' })
      return Array.isArray(list) ? list.map(normalizeSquad) : []
    } catch {
      return []
    }
  },

  async findSquadByCode(inviteCode: string): Promise<Squad | null> {
    const cleanCode = inviteCode.trim()
    if (!/^\d{6}$/.test(cleanCode)) return null
    ensureInit()
    const db = getCloud().database()
    try {
      const res = await db
        .collection('squads')
        .where({ inviteCode: cleanCode })
        .limit(1)
        .get()
      if (!res.data || res.data.length === 0) return null
      return normalizeSquad(res.data[0])
    } catch {
      return null
    }
  },

  async createSquad(name: string): Promise<Squad> {
    const raw = await callFn<Record<string, any>>('squadAction', {
      action: 'createSquad',
      name,
    })
    return normalizeSquad(raw)
  },

  async joinSquadByCode(inviteCode: string): Promise<JoinSquadResult> {
    const raw = await callFn<{ squad: Record<string, any>; alreadyMember: boolean }>(
      'squadAction',
      {
        action: 'joinByCode',
        inviteCode,
      },
    )
    return {
      squad: normalizeSquad(raw.squad),
      alreadyMember: Boolean(raw.alreadyMember),
    }
  },

  async leaveSquad(squadId: string): Promise<void> {
    await callFn('squadAction', { action: 'leaveSquad', squadId })
  },

  async dissolveSquad(squadId: string): Promise<void> {
    await callFn('squadAction', { action: 'dissolveSquad', squadId })
  },

  async listMyRooms(squadId?: string): Promise<{ active: RoomWithMyState[]; history: RoomWithMyState[] }> {
    ensureInit()
    const me = await this.getCurrentUser()
    const db = getCloud().database()
    const _ = db.command

    const [memberRes, hostRes] = await Promise.all([
      db.collection('room_members').where({ openid: me._id }).orderBy('updatedAt', 'desc').limit(50).get(),
      squadId
        ? db.collection('rooms').where({ squadId }).orderBy('updatedAt', 'desc').limit(50).get()
        : db.collection('rooms').where({ hostOpenid: me._id }).orderBy('updatedAt', 'desc').limit(50).get(),
    ])

    const myMemberMap = new Map<string, RoomMember>()
    const roomIdSet = new Set<string>()

    for (const doc of memberRes.data || []) {
      const m = normalizeMember(doc)
      myMemberMap.set(m.roomId, m)
      if (!squadId) {
        roomIdSet.add(m.roomId)
      }
    }

    const roomMap = new Map<string, Room>()
    for (const doc of hostRes.data || []) {
      const r = normalizeRoom(doc)
      roomMap.set(r._id, r)
      roomIdSet.add(r._id)
    }

    // 「全部」视图下额外拉取我所在固定小队的全部近期车队（含历史，集合未建时静默跳过）
    if (!squadId) {
      try {
        const mySquadMembersRes = await db
          .collection('squad_members')
          .where({ openid: me._id })
          .limit(50)
          .get()
        const mySquadIds = Array.from(
          new Set((mySquadMembersRes.data || []).map((d: any) => String(d.squadId || '')).filter(Boolean)),
        )
        if (mySquadIds.length > 0) {
          const squadRoomsRes = await db
            .collection('rooms')
            .where({
              squadId: _.in(mySquadIds.slice(0, 50)),
            })
            .orderBy('updatedAt', 'desc')
            .limit(50)
            .get()
          for (const doc of squadRoomsRes.data || []) {
            const r = normalizeRoom(doc)
            roomMap.set(r._id, r)
            roomIdSet.add(r._id)
          }
        }
      } catch {
        // ignore if squad collections are not created yet
      }

      const missingIds = Array.from(roomIdSet).filter((id) => !roomMap.has(id))
      if (missingIds.length > 0) {
        const extraRes = await db
          .collection('rooms')
          .where({ _id: _.in(missingIds.slice(0, 50)) })
          .get()
        for (const doc of extraRes.data || []) {
          const r = normalizeRoom(doc)
          roomMap.set(r._id, r)
        }
      }
    }

    const active: RoomWithMyState[] = []
    const history: RoomWithMyState[] = []

    roomMap.forEach((room) => {
      if (squadId && room.squadId !== squadId) return
      const entry: RoomWithMyState = {
        room,
        myMember: myMemberMap.get(room._id) || null,
      }
      if (room.status === 'open' || room.status === 'checking') {
        active.push(entry)
      } else {
        history.push(entry)
      }
    })

    active.sort((a, b) => {
      if (a.room.isImmediate !== b.room.isImmediate) return a.room.isImmediate ? -1 : 1
      return new Date(a.room.startTime).getTime() - new Date(b.room.startTime).getTime()
    })
    history.sort((a, b) => new Date(b.room.updatedAt).getTime() - new Date(a.room.updatedAt).getTime())

    return { active, history: history.slice(0, 20) }
  },

  async getRoomDetail(roomId: string): Promise<RoomDetail | null> {
    ensureInit()
    const db = getCloud().database()
    try {
      const [roomRes, membersRes] = await Promise.all([
        db.collection('rooms').doc(roomId).get(),
        db.collection('room_members').where({ roomId }).limit(100).get(),
      ])
      if (!roomRes.data) return null
      return {
        room: normalizeRoom(roomRes.data),
        members: (membersRes.data || []).map(normalizeMember),
      }
    } catch {
      return null
    }
  },

  async findRoomByCode(code: string): Promise<Room | null> {
    const cleanCode = code.trim()
    if (!/^\d{4}$/.test(cleanCode)) return null
    ensureInit()
    const db = getCloud().database()
    const res = await db
      .collection('rooms')
      .where({ roomCode: cleanCode })
      .orderBy('createdAt', 'desc')
      .limit(5)
      .get()
    const list = (res.data || []).map(normalizeRoom)
    if (list.length === 0) return null
    const active = list.find((r) => r.status === 'open' || r.status === 'checking')
    return active || list[0]
  },

  watchRoom(
    roomId: string,
    onChange: (detail: RoomDetail | null) => void,
    onError?: (err: unknown) => void,
  ): () => void {
    ensureInit()
    const db = getCloud().database()
    let latestRoom: Room | null | undefined
    let latestMembers: RoomMember[] | undefined
    let closed = false

    const emit = () => {
      if (closed) return
      if (latestRoom === undefined) return
      if (latestRoom === null) {
        onChange(null)
        return
      }
      if (latestMembers === undefined) return
      onChange({
        room: latestRoom,
        members: latestMembers,
      })
    }

    const roomWatcher = db
      .collection('rooms')
      .doc(roomId)
      .watch({
        onChange(snapshot) {
          latestRoom = snapshot.docs && snapshot.docs.length > 0 ? normalizeRoom(snapshot.docs[0]) : null
          emit()
        },
        onError(err) {
          onError?.(err)
        },
      })

    const memberWatcher = db
      .collection('room_members')
      .where({ roomId })
      .watch({
        onChange(snapshot) {
          latestMembers = (snapshot.docs || []).map(normalizeMember)
          emit()
        },
        onError(err) {
          onError?.(err)
        },
      })

    return () => {
      closed = true
      try {
        roomWatcher.close()
      } catch {
        // ignore close error
      }
      try {
        memberWatcher.close()
      } catch {
        // ignore close error
      }
    }
  },

  async createRoom(input: CreateRoomInput): Promise<Room> {
    const raw = await callFn<Record<string, any>>('roomAction', {
      action: 'createRoom',
      ...input,
    })
    return normalizeRoom(raw)
  },

  async updateState(input: UpdateStateInput): Promise<UpdateStateResult> {
    const raw = await callFn<Record<string, any>>('roomAction', {
      action: 'updateState',
      ...input,
    })
    return {
      room: normalizeRoom(raw.room),
      member: raw.member ? normalizeMember(raw.member) : null,
      promotedOpenid: raw.promotedOpenid || null,
      finalState: raw.finalState,
    }
  },

  async startReadyCheck(roomId: string): Promise<StartReadyCheckResult> {
    const raw = await callFn<{
      room: Record<string, any>
      members: Record<string, any>[]
      notifiedCount?: number
    }>('roomAction', {
      action: 'startReadyCheck',
      roomId,
    })
    return {
      room: normalizeRoom(raw.room),
      members: (raw.members || []).map(normalizeMember),
      notifiedCount: Number(raw.notifiedCount || 0),
    }
  },

  async confirmReady(roomId: string): Promise<RoomMember> {
    const raw = await callFn<Record<string, any>>('roomAction', {
      action: 'confirmReady',
      roomId,
    })
    return normalizeMember(raw)
  },

  async updateRoom(input: UpdateRoomInput): Promise<RoomDetail> {
    const raw = await callFn<{ room: Record<string, any>; members: Record<string, any>[] }>(
      'roomAction',
      {
        action: 'updateRoom',
        ...input,
      },
    )
    return {
      room: normalizeRoom(raw.room),
      members: (raw.members || []).map(normalizeMember),
    }
  },

  async updateReminder(input: UpdateReminderInput): Promise<RoomMember> {
    const raw = await callFn<Record<string, any>>('roomAction', {
      action: 'updateReminder',
      ...input,
    })
    return normalizeMember(raw)
  },

  async closeRoom(
    roomId: string,
    status: Extract<RoomStatus, 'finished' | 'cancelled'>,
  ): Promise<Room> {
    const raw = await callFn<Record<string, any>>('roomAction', {
      action: 'closeRoom',
      roomId,
      status,
    })
    return normalizeRoom(raw)
  },
}
