import { CLOUD_ENV_ID } from '@/config/app'
import type {
  AddCustomGameInput,
  CreateRoomInput,
  Room,
  RoomDetail,
  RoomMember,
  RoomStatus,
  RoomWithMyState,
  UpdateProfileInput,
  UpdateRoomInput,
  UpdateStateInput,
  UpdateStateResult,
  UserProfile,
} from '@/types/squad'

let inited = false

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
    updatedAt: normalizeDate(raw.updatedAt),
  }
}

async function callFn<T>(name: 'userProfile' | 'roomAction', data: Record<string, unknown>): Promise<T> {
  ensureInit()
  const res = await getCloud().callFunction({ name, data })
  const payload = res?.result as { ok?: boolean; data?: T; error?: string } | undefined
  if (!payload || payload.ok === false) {
    throw new Error(payload?.error || '云函数调用失败，请稍后重试')
  }
  return payload.data as T
}

async function uploadAvatarIfNeeded(avatarUrl: string, openid: string): Promise<string> {
  if (!avatarUrl) return ''
  const isTemp =
    avatarUrl.startsWith('wxfile://') ||
    avatarUrl.startsWith('http://tmp/') ||
    avatarUrl.startsWith('https://tmp/')
  if (!isTemp) return avatarUrl
  ensureInit()
  const extMatch = avatarUrl.match(/\.(png|jpg|jpeg|webp)$/i)
  const ext = extMatch ? extMatch[1].toLowerCase() : 'png'
  const cloudPath = `avatars/${openid}-${Date.now()}.${ext}`
  const uploaded = await getCloud().uploadFile({
    cloudPath,
    filePath: avatarUrl,
  })
  return uploaded.fileID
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

  async getCurrentUser(): Promise<UserProfile> {
    return callFn<UserProfile>('userProfile', { action: 'get' })
  },

  async updateProfile(input: UpdateProfileInput): Promise<UserProfile> {
    const current = await this.getCurrentUser()
    const avatarUrl = await uploadAvatarIfNeeded(input.avatarUrl, current._id)
    return callFn<UserProfile>('userProfile', {
      action: 'update',
      nickName: input.nickName,
      avatarUrl,
    })
  },

  async addCustomGame(input: AddCustomGameInput): Promise<UserProfile> {
    return callFn<UserProfile>('userProfile', {
      action: 'addCustomGame',
      name: input.name,
      defaultSize: input.defaultSize,
    })
  },

  async removeCustomGame(gameId: string): Promise<UserProfile> {
    return callFn<UserProfile>('userProfile', {
      action: 'removeCustomGame',
      gameId,
    })
  },

  async listMyRooms(): Promise<{ active: RoomWithMyState[]; history: RoomWithMyState[] }> {
    ensureInit()
    const me = await this.getCurrentUser()
    const db = getCloud().database()
    const _ = db.command

    const [memberRes, hostRes] = await Promise.all([
      db.collection('room_members').where({ openid: me._id }).orderBy('updatedAt', 'desc').limit(50).get(),
      db.collection('rooms').where({ hostOpenid: me._id }).orderBy('updatedAt', 'desc').limit(50).get(),
    ])

    const myMemberMap = new Map<string, RoomMember>()
    const roomIdSet = new Set<string>()

    for (const doc of memberRes.data || []) {
      const m = normalizeMember(doc)
      myMemberMap.set(m.roomId, m)
      roomIdSet.add(m.roomId)
    }

    const roomMap = new Map<string, Room>()
    for (const doc of hostRes.data || []) {
      const r = normalizeRoom(doc)
      roomMap.set(r._id, r)
      roomIdSet.add(r._id)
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

    const active: RoomWithMyState[] = []
    const history: RoomWithMyState[] = []

    roomMap.forEach((room) => {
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

  async startReadyCheck(roomId: string): Promise<RoomDetail> {
    const raw = await callFn<{ room: Record<string, any>; members: Record<string, any>[] }>(
      'roomAction',
      {
        action: 'startReadyCheck',
        roomId,
      },
    )
    return {
      room: normalizeRoom(raw.room),
      members: (raw.members || []).map(normalizeMember),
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
