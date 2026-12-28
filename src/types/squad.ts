export type RoomStatus = 'open' | 'checking' | 'finished' | 'cancelled'
export type MemberState = 'joined' | 'waitlist' | 'maybe' | 'declined'
export type ActionMemberState = MemberState | 'leave'
export type SquadRole = 'owner' | 'member'

export interface SquadMember {
  _id: string
  squadId: string
  openid: string
  nickName: string
  avatarUrl: string
  role: SquadRole
  joinedAt: string
}

export interface Squad {
  _id: string
  name: string
  inviteCode: string
  ownerOpenid: string
  ownerName: string
  memberCount: number
  createdAt: string
  updatedAt: string
  myRole?: SquadRole
  members?: SquadMember[]
}

export interface JoinSquadResult {
  squad: Squad
  alreadyMember: boolean
}

export interface CustomGame {
  id: string
  name: string
  defaultSize: number
  createdAt: string
}

export interface GameOption {
  id: string
  name: string
  defaultSize: number
  isPreset: boolean
}

export interface UserProfile {
  _id: string
  nickName: string
  avatarUrl: string
  customGames: CustomGame[]
  defaultGameName?: string
  defaultPlayers?: number
  gameSizeOverrides?: Record<string, number>
  updatedAt: string
}

export interface Room {
  _id: string
  roomCode: string
  squadId: string
  squadName: string
  hostOpenid: string
  hostName: string
  gameName: string
  startTime: string
  isImmediate: boolean
  maxPlayers: number
  note: string
  status: RoomStatus
  readyCheckRound: number
  readyCheckAt: string | null
  joinedCount: number
  waitlistOrder: string[]
  createdAt: string
  updatedAt: string
}

export interface RoomMember {
  _id: string
  roomId: string
  openid: string
  nickName: string
  avatarUrl: string
  state: MemberState
  maybeNote: string
  joinedAt: string
  readyRound: number
  readyAt: string | null
  reminderEnabled?: boolean
  remindBeforeMinutes?: number
  notifyQuota?: number
  remindedAt?: string | null
  updatedAt: string
}

export interface RoomWithMyState {
  room: Room
  myMember: RoomMember | null
}

export interface RoomDetail {
  room: Room
  members: RoomMember[]
}

export interface StartReadyCheckResult extends RoomDetail {
  notifiedCount?: number
}

export interface CreateRoomInput {
  gameName: string
  startTime: string
  isImmediate: boolean
  maxPlayers: number
  note: string
  squadId?: string
  reminderEnabled?: boolean
  remindBeforeMinutes?: number
  grantedQuota?: boolean
}

export interface UpdateRoomInput {
  roomId: string
  startTime: string
  isImmediate: boolean
  maxPlayers: number
  note: string
}

export interface UpdateStateInput {
  roomId: string
  state: ActionMemberState
  maybeNote?: string
  reminderEnabled?: boolean
  remindBeforeMinutes?: number
  grantedQuota?: boolean
}

export interface UpdateReminderInput {
  roomId: string
  reminderEnabled: boolean
  remindBeforeMinutes: number
  grantedQuota?: boolean
}

export interface UpdateStateResult {
  room: Room
  member: RoomMember | null
  promotedOpenid?: string | null
  finalState: ActionMemberState
}

export interface UpdateProfileInput {
  nickName: string
  avatarUrl: string
}

export interface AddCustomGameInput {
  name: string
  defaultSize: number
}

export interface SetUserDefaultsInput {
  defaultGameName: string
  defaultPlayers: number
}
