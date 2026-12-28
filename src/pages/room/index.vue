<template>
  <view class="page">
    <view v-if="loading" class="card state-card">
      <view class="state-title">正在进入房间...</view>
    </view>

    <view v-else-if="!room" class="card state-card">
      <view class="state-title">房间不存在或已失效</view>
      <button class="btn-primary back-btn" @tap="goHome">返回我的车队</button>
    </view>

    <template v-else>
      <!-- 刚发车提示 -->
      <view v-if="justCreated" class="just-created-tip">
        {{
          room.roomCode
            ? `车队已发好！房间号 ${room.roomCode}，点「复制喊人邀请」粘到微信群喊人上车`
            : '车队已发好！快点下方「复制喊人邀请」喊朋友上车'
        }}
      </view>

      <!-- 车队信息主卡 -->
      <view class="hero-card">
        <view class="hero-top">
          <view class="hero-top-left">
            <view class="game-badge">{{ room.gameName }}</view>
            <view v-if="room.squadName" class="squad-badge">{{ room.squadName }}</view>
            <view v-if="room.roomCode" class="room-code-pill" @tap="onCopyRoomCode">
              房间号 {{ room.roomCode }}
            </view>
          </view>
          <view class="status-badge" :class="`status-${room.status}`">
            {{ statusLabel }}
          </view>
        </view>

        <view class="hero-time">{{ formattedTime }}</view>

        <view class="hero-count-row">
          <view class="hero-count-text">
            正式车位
            <text class="hero-count-strong">{{ room.joinedCount }}/{{ room.maxPlayers }}</text>
            <text v-if="waitlistMembers.length > 0" class="hero-wait-text">
              · 候补 {{ waitlistMembers.length }} 人
            </text>
          </view>
          <view class="hero-host">房主：{{ room.hostName }}</view>
        </view>

        <view class="hero-progress-track">
          <view
            class="hero-progress-bar"
            :class="{
              'hero-progress-full': room.joinedCount >= room.maxPlayers,
              'hero-progress-checking': room.status === 'checking',
            }"
            :style="{ width: progressPercent }"
          />
        </view>

        <view v-if="room.note" class="hero-note">{{ room.note }}</view>

        <view class="invite-actions">
          <button class="share-btn invite-copy-btn" @tap="onCopyInvite">
            复制喊人邀请
          </button>
          <button class="share-btn invite-wx-btn" open-type="share" @tap="onTapShareHint">
            微信转发
          </button>
        </view>
      </view>

      <!-- Ready 点名横幅 -->
      <view v-if="room.status === 'checking'" class="ready-banner">
        <view class="ready-banner-top">
          <view class="ready-banner-title">Ready 点名进行中</view>
          <view class="ready-banner-progress">
            {{ readyCount }}/{{ joinedMembers.length }} 已就位
          </view>
        </view>
        <view class="ready-banner-sub">
          {{
            allReady
              ? '全员已 Ready！可以上号开黑了'
              : myMember?.state === 'joined'
                ? myIsReady
                  ? '你已确认就位，等其他队友点名'
                  : '上号准备好了吗？点下方按钮确认就位'
                : '正式车位正在点名确认中'
          }}
        </view>
        <button
          v-if="myMember?.state === 'joined' && !myIsReady"
          class="btn-ready ready-cta"
          :disabled="actionLoading"
          @tap="onConfirmReady"
        >
          我 Ready 了！
        </button>
      </view>

      <!-- 三态表态区 -->
      <view v-if="isRoomActive" class="card action-card">
        <view class="section-title">我的状态</view>
        <view class="state-btns">
          <button
            class="state-btn"
            :class="{
              'state-btn-joined': myMember?.state === 'joined',
              'state-btn-waitlist': myMember?.state === 'waitlist',
            }"
            :disabled="actionLoading"
            @tap="onSelectState('joined')"
          >
            <text class="state-btn-main">{{ joinButtonText }}</text>
            <text class="state-btn-sub">{{ joinButtonSub }}</text>
          </button>

          <button
            class="state-btn"
            :class="{ 'state-btn-maybe': myMember?.state === 'maybe' }"
            :disabled="actionLoading"
            @tap="openMaybeModal"
          >
            <text class="state-btn-main">待定 / 晚点</text>
            <text class="state-btn-sub">不占车位</text>
          </button>

          <button
            class="state-btn"
            :class="{ 'state-btn-declined': myMember?.state === 'declined' }"
            :disabled="actionLoading"
            @tap="onSelectState('declined')"
          >
            <text class="state-btn-main">今晚鸽了</text>
            <text class="state-btn-sub">明确缺席</text>
          </button>
        </view>

        <view v-if="myMember && !isHost" class="leave-row" @tap="onLeaveRoom">
          退出本房间
        </view>
      </view>

      <!-- 开黑前微信提醒设置 -->
      <view
        v-if="isRoomActive && !room.isImmediate && (myMember?.state === 'joined' || myMember?.state === 'waitlist')"
        class="card remind-card"
      >
        <view class="remind-card-top">
          <view class="section-title">开黑前微信提醒</view>
          <view
            class="remind-status-tag"
            :class="myMember.reminderEnabled ? 'remind-on' : myMember.remindedAt ? 'remind-sent' : 'remind-off'"
          >
            {{
              myMember.reminderEnabled
                ? `已开启 · 提前 ${myMember.remindBeforeMinutes || 10} 分`
                : myMember.remindedAt
                  ? '本场已发送'
                  : '未开启'
            }}
          </view>
        </view>
        <view class="remind-option-row">
          <view
            v-for="m in remindBeforeOptions"
            :key="m"
            class="remind-option-chip"
            :class="{
              'remind-option-active':
                !remindCustomMode &&
                myMember.reminderEnabled &&
                (myMember.remindBeforeMinutes || 10) === m,
            }"
            @tap="onSetReminderMinutes(m)"
          >
            提前 {{ m }} 分
          </view>
          <view
            class="remind-option-chip"
            :class="{ 'remind-option-active': remindCustomMode }"
            @tap="openCustomRemindRow"
          >
            自定义
          </view>
          <view
            class="remind-option-chip"
            :class="{ 'remind-option-off': !remindCustomMode && !myMember.reminderEnabled }"
            @tap="onSetReminderMinutes(0)"
          >
            关闭
          </view>
        </view>
        <view v-if="remindCustomMode" class="stepper-wrap remind-custom-row">
          <view class="stepper">
            <view class="stepper-btn" @tap="stepCustomRemind(-5)">−</view>
            <input
              v-model="remindCustomDraft"
              class="stepper-input"
              type="number"
              :maxlength="3"
              :cursor-spacing="100"
              @input="onCustomRemindInput"
            />
            <view class="stepper-btn" @tap="stepCustomRemind(5)">+</view>
          </view>
          <button class="remind-apply-btn" :disabled="actionLoading" @tap="onApplyCustomRemind">
            应用
          </button>
        </view>
      </view>

      <!-- 正式车位 -->
      <view class="card">
        <view class="list-head">
          <view class="section-title">正式车位</view>
          <text class="list-count">{{ joinedMembers.length }}/{{ room.maxPlayers }}</text>
        </view>
        <view class="member-list">
          <view v-for="m in joinedMembers" :key="m._id" class="member-row">
            <image v-if="m.avatarUrl" class="member-avatar" :src="m.avatarUrl" mode="aspectFill" />
            <view v-else class="member-avatar member-avatar-text">{{ initialOf(m.nickName) }}</view>
            <view class="member-info">
              <view class="member-name-row">
                <text class="member-name">{{ m.nickName }}</text>
                <text v-if="m.openid === room.hostOpenid" class="tag-host">房主</text>
                <text v-if="m.openid === user?._id" class="tag-me">我</text>
              </view>
            </view>
            <view v-if="room.status === 'checking'" class="member-ready-tag" :class="isMemberReady(m) ? 'is-ready' : 'not-ready'">
              {{ isMemberReady(m) ? '已 Ready' : '待确认' }}
            </view>
          </view>

          <view v-for="slot in emptySlotCount" :key="`empty-${slot}`" class="empty-slot">
            <view class="empty-slot-circle">+</view>
            <text class="empty-slot-text">虚位以待，喊朋友上车</text>
          </view>
        </view>
      </view>

      <!-- 候补队列 -->
      <view v-if="waitlistMembers.length > 0" class="card">
        <view class="list-head">
          <view class="section-title">候补队列</view>
          <text class="list-count waitlist-count">{{ waitlistMembers.length }} 人排队中</text>
        </view>
        <view class="member-list">
          <view v-for="(m, idx) in waitlistMembers" :key="m._id" class="member-row">
            <view class="wait-rank">#{{ idx + 1 }}</view>
            <image v-if="m.avatarUrl" class="member-avatar" :src="m.avatarUrl" mode="aspectFill" />
            <view v-else class="member-avatar member-avatar-text">{{ initialOf(m.nickName) }}</view>
            <view class="member-info">
              <view class="member-name-row">
                <text class="member-name">{{ m.nickName }}</text>
                <text v-if="m.openid === user?._id" class="tag-me">我</text>
              </view>
              <view class="member-sub">有人下车自动顺位补上</view>
            </view>
          </view>
        </view>
      </view>

      <!-- 待定 / 晚点 -->
      <view v-if="maybeMembers.length > 0" class="card">
        <view class="list-head">
          <view class="section-title">待定 / 晚点</view>
          <text class="list-count">{{ maybeMembers.length }} 人</text>
        </view>
        <view class="member-list">
          <view v-for="m in maybeMembers" :key="m._id" class="member-row">
            <image v-if="m.avatarUrl" class="member-avatar" :src="m.avatarUrl" mode="aspectFill" />
            <view v-else class="member-avatar member-avatar-text">{{ initialOf(m.nickName) }}</view>
            <view class="member-info">
              <view class="member-name-row">
                <text class="member-name">{{ m.nickName }}</text>
                <text v-if="m.openid === user?._id" class="tag-me">我</text>
              </view>
              <view v-if="m.maybeNote" class="member-sub">{{ m.maybeNote }}</view>
            </view>
          </view>
        </view>
      </view>

      <!-- 今晚鸽了 -->
      <view v-if="declinedMembers.length > 0" class="card">
        <view class="list-head">
          <view class="section-title">今晚鸽了</view>
          <text class="list-count">{{ declinedMembers.length }} 人</text>
        </view>
        <view class="declined-tags">
          <view v-for="m in declinedMembers" :key="m._id" class="declined-chip">
            {{ m.nickName }}
          </view>
        </view>
      </view>

      <!-- 房主管理区 -->
      <view v-if="isHost && isRoomActive" class="card host-card">
        <view class="section-title">房主管理</view>
        <button
          class="btn-ready host-ready-btn"
          :disabled="actionLoading"
          @tap="onStartReadyCheck"
        >
          {{ room.status === 'checking' ? '重新发起 Ready 点名' : '发起 Ready 点名' }}
        </button>
        <view class="host-btn-row">
          <button class="btn-secondary host-btn-item" @tap="openEditModal">修改车队</button>
          <button class="btn-ghost host-btn-item" @tap="onCloseRoom('finished')">结束开黑</button>
          <button class="btn-danger-ghost host-btn-item" @tap="onCloseRoom('cancelled')">解散</button>
        </view>
      </view>

      <view v-if="!isRoomActive" class="card ended-card">
        <view class="ended-text">本场车队{{ statusLabel }}，感谢开黑！</view>
        <button class="btn-secondary ended-btn" @tap="goHome">返回我的车队</button>
      </view>
    </template>

    <!-- 待定说明弹窗（预设标签） -->
    <view v-if="maybeModalVisible" class="modal-mask" @tap="closeMaybeModal">
      <view class="modal-panel" @tap.stop>
        <view class="modal-title">待定 / 晚点说明</view>
        <view class="modal-subtitle">可选一个预设说明，方便大家安排时间</view>
        <view class="preset-chip-grid modal-chips">
          <view
            v-for="item in maybeNotePresets"
            :key="item"
            class="preset-chip"
            :class="{ 'preset-chip-active': draftMaybeNote === item }"
            @tap="pickMaybeNote(item)"
          >
            {{ item }}
          </view>
        </view>
        <view class="modal-actions">
          <button class="btn-ghost action-half" @tap="closeMaybeModal">取消</button>
          <button class="btn-primary action-half" @tap="confirmMaybe">确定</button>
        </view>
      </view>
    </view>

    <!-- 房主编辑车队弹窗 -->
    <view v-if="editModalVisible && room" class="modal-mask" @tap="closeEditModal">
      <view class="modal-panel" @tap.stop>
        <view class="modal-title">修改车队信息</view>

        <view class="field">
          <view class="field-label">人数上限（扩编会自动提拔候补，当前 {{ editMaxPlayers }} 人）</view>
          <view class="count-row">
            <view
              v-for="cnt in quickPlayerCounts"
              :key="cnt"
              class="count-chip"
              :class="{
                'count-chip-active': !editCustomCountMode && editMaxPlayers === cnt,
                'count-chip-disabled': cnt < room.joinedCount,
              }"
              @tap="pickEditMaxPlayers(cnt)"
            >
              <text>{{ cnt }}人</text>
            </view>
            <view
              class="count-chip"
              :class="{ 'count-chip-active': editCustomCountMode }"
              @tap="enableEditCustomCount"
            >
              <text>自定义</text>
            </view>
          </view>
          <view v-if="editCustomCountMode" class="stepper-wrap">
            <view class="stepper">
              <view class="stepper-btn" @tap="stepEditMaxPlayers(-1)">−</view>
              <input
                v-model="editCountDraft"
                class="stepper-input"
                type="number"
                :maxlength="2"
                :adjust-position="false"
                @input="onEditCountInput"
                @blur="commitEditCount"
              />
              <view class="stepper-btn" @tap="stepEditMaxPlayers(1)">+</view>
            </view>
            <text class="stepper-hint">范围 {{ Math.max(minPlayersLimit, room.joinedCount) }}~{{ maxPlayersLimit }} 人</text>
          </view>
        </view>

        <view class="field">
          <view class="field-label">开黑时间</view>
          <view class="edit-time-toggle">
            <view
              class="toggle-pill"
              :class="{ 'toggle-pill-active': editIsImmediate }"
              @tap="editIsImmediate = true"
            >
              马上开
            </view>
            <view
              class="toggle-pill"
              :class="{ 'toggle-pill-active': !editIsImmediate }"
              @tap="editIsImmediate = false"
            >
              指定时间
            </view>
          </view>
          <view v-if="!editIsImmediate" class="edit-pickers">
            <picker mode="date" :value="editDate" @change="onEditDateChange">
              <view class="picker-mini">{{ editDate }}</view>
            </picker>
            <picker mode="time" :value="editTime" @change="onEditTimeChange">
              <view class="picker-mini">{{ editTime }}</view>
            </picker>
          </view>
        </view>

        <view class="field">
          <view class="field-label">车队标签（可选，最多选 {{ maxNoteTags }} 个）</view>
          <view class="preset-chip-grid">
            <view
              v-for="tag in roomNotePresets"
              :key="tag"
              class="preset-chip"
              :class="{ 'preset-chip-active': editNoteTags.includes(tag) }"
              @tap="toggleEditNoteTag(tag)"
            >
              {{ tag }}
            </view>
          </view>
        </view>

        <view class="modal-actions">
          <button class="btn-ghost action-half" @tap="closeEditModal">取消</button>
          <button class="btn-primary action-half" :disabled="actionLoading" @tap="onSaveEdit">
            保存修改
          </button>
        </view>
      </view>
    </view>

    <ProfileModal
      v-model:visible="profileModalVisible"
      :initial-name="user?.nickName || ''"
      :initial-avatar="user?.avatarUrl || ''"
      @saved="onProfileSaved"
    />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShareAppMessage, onUnload } from '@dcloudio/uni-app'
import ProfileModal from '@/components/ProfileModal.vue'
import {
  MAX_PLAYERS,
  MAX_REMIND_BEFORE_MINUTES,
  MAX_ROOM_NOTE_TAGS,
  MAYBE_NOTE_PRESETS,
  MIN_PLAYERS,
  MIN_REMIND_BEFORE_MINUTES,
  QUICK_PLAYER_COUNTS,
  REMIND_BEFORE_OPTIONS,
  ROOM_NOTE_PRESETS,
  STATUS_LABEL_MAP,
} from '@/config/app'
import { dataService, isMockMode } from '@/services/dataService'
import type { ActionMemberState, Room, RoomDetail, RoomMember, UserProfile } from '@/types/squad'
import {
  buildInviteCopyText,
  buildShareTitle,
  formatDateInputValue,
  formatRoomTime,
  formatTimeInputValue,
  parseDateTime,
} from '@/utils/time'
import { markClipboardHandled } from '@/utils/clipboard'
import {
  getPreferredRemindMinutes,
  requestReminderSubscribe,
  savePreferredRemindMinutes,
} from '@/utils/reminder'

const quickPlayerCounts = QUICK_PLAYER_COUNTS
const remindBeforeOptions = REMIND_BEFORE_OPTIONS
const minPlayersLimit = MIN_PLAYERS
const maxPlayersLimit = MAX_PLAYERS
const minRemindLimit = MIN_REMIND_BEFORE_MINUTES
const maxRemindLimit = MAX_REMIND_BEFORE_MINUTES
const roomNotePresets = ROOM_NOTE_PRESETS
const maybeNotePresets = MAYBE_NOTE_PRESETS
const maxNoteTags = MAX_ROOM_NOTE_TAGS
const remindCustomMode = ref(false)
const remindCustomDraft = ref('20')

const roomId = ref('')
const justCreated = ref(false)
const loading = ref(true)
const actionLoading = ref(false)
const user = ref<UserProfile | null>(null)
const room = ref<Room | null>(null)
const members = ref<RoomMember[]>([])

const profileModalVisible = ref(false)
let pendingActionAfterProfile: (() => void) | null = null

const maybeModalVisible = ref(false)
const draftMaybeNote = ref('')

const editModalVisible = ref(false)
const editMaxPlayers = ref(5)
const editCustomCountMode = ref(false)
const editCountDraft = ref('5')
const editIsImmediate = ref(false)
const editDate = ref(formatDateInputValue(new Date()))
const editTime = ref(formatTimeInputValue(new Date()))
const editNoteTags = ref<string[]>([])

let stopWatch: (() => void) | null = null

const isRoomActive = computed(() => room.value?.status === 'open' || room.value?.status === 'checking')
const isHost = computed(() => Boolean(room.value && user.value && room.value.hostOpenid === user.value._id))
const statusLabel = computed(() => (room.value ? STATUS_LABEL_MAP[room.value.status] || room.value.status : ''))
const formattedTime = computed(() =>
  room.value ? formatRoomTime(room.value.startTime, room.value.isImmediate) : '',
)

const progressPercent = computed(() => {
  if (!room.value) return '0%'
  const ratio = Math.min(1, Math.max(0, room.value.joinedCount / Math.max(1, room.value.maxPlayers)))
  return `${Math.round(ratio * 100)}%`
})

const joinedMembers = computed(() =>
  members.value
    .filter((m) => m.state === 'joined')
    .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()),
)

const waitlistMembers = computed(() => {
  const list = members.value.filter((m) => m.state === 'waitlist')
  const order = room.value?.waitlistOrder || []
  return list.sort((a, b) => {
    const ia = order.indexOf(a.openid)
    const ib = order.indexOf(b.openid)
    if (ia >= 0 && ib >= 0) return ia - ib
    return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()
  })
})

const maybeMembers = computed(() =>
  members.value
    .filter((m) => m.state === 'maybe')
    .sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()),
)

const declinedMembers = computed(() =>
  members.value
    .filter((m) => m.state === 'declined')
    .sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()),
)

const myMember = computed(() => {
  if (!user.value) return null
  return members.value.find((m) => m.openid === user.value!._id) || null
})

const emptySlotCount = computed(() => {
  if (!room.value) return 0
  return Math.max(0, room.value.maxPlayers - joinedMembers.value.length)
})

function isMemberReady(member: RoomMember): boolean {
  if (!room.value || room.value.readyCheckRound <= 0) return false
  return member.readyRound === room.value.readyCheckRound
}

const readyCount = computed(() => joinedMembers.value.filter((m) => isMemberReady(m)).length)
const myIsReady = computed(() => Boolean(myMember.value && isMemberReady(myMember.value)))
const allReady = computed(
  () => joinedMembers.value.length > 0 && readyCount.value === joinedMembers.value.length,
)

const joinButtonText = computed(() => {
  if (myMember.value?.state === 'joined') return '已上车'
  if (myMember.value?.state === 'waitlist') return '候补排队中'
  if (room.value && room.value.joinedCount >= room.value.maxPlayers) return '满员候补'
  return '上车'
})

const joinButtonSub = computed(() => {
  if (myMember.value?.state === 'joined') return '已占正式坑位'
  if (myMember.value?.state === 'waitlist') return '空位自动补上'
  if (room.value && room.value.joinedCount >= room.value.maxPlayers) return '退坑顺位替补'
  return '占一个正式坑位'
})

function initialOf(name: string): string {
  const trimmed = name.trim()
  return trimmed ? trimmed.slice(0, 1).toUpperCase() : '?'
}

function applyDetail(detail: RoomDetail | null) {
  if (!detail) {
    room.value = null
    members.value = []
    return
  }
  room.value = detail.room
  members.value = detail.members
}

async function initRoom() {
  loading.value = true
  try {
    const [me, detail] = await Promise.all([
      dataService.getCurrentUser(),
      dataService.getRoomDetail(roomId.value),
    ])
    user.value = me
    applyDetail(detail)

    if (stopWatch) stopWatch()
    stopWatch = dataService.watchRoom(
      roomId.value,
      (nextDetail) => applyDetail(nextDetail),
      (err) => {
        console.warn('[watchRoom] error:', err)
      },
    )
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '加载房间失败',
      icon: 'none',
    })
  } finally {
    loading.value = false
  }
}

onLoad((options) => {
  const id = (options as Record<string, string | undefined>)?.id
  const createdFlag = (options as Record<string, string | undefined>)?.justCreated
  justCreated.value = createdFlag === '1'
  if (!id) {
    loading.value = false
    return
  }
  roomId.value = id
  initRoom()
})

onUnload(() => {
  if (stopWatch) {
    stopWatch()
    stopWatch = null
  }
})

onShareAppMessage(() => {
  if (!room.value) {
    return {
      title: 'Ready 了吗 · 朋友约开黑小工具',
      path: '/pages/index/index',
      imageUrl: '/static/logo.png',
    }
  }
  return {
    title: buildShareTitle(room.value, readyCount.value),
    path: `/pages/room/index?id=${room.value._id}`,
    imageUrl: '/static/logo.png',
  }
})

function onCopyRoomCode() {
  if (!room.value?.roomCode) return
  const code = room.value.roomCode
  markClipboardHandled('room', code)
  uni.setClipboardData({
    data: code,
    success: () => {
      uni.showToast({ title: `已复制房间号 ${code}`, icon: 'success' })
    },
  })
}

function onCopyInvite() {
  if (!room.value) return
  if (room.value.roomCode) {
    markClipboardHandled('room', room.value.roomCode)
  }
  uni.setClipboardData({
    data: buildInviteCopyText(room.value, readyCount.value),
    success: () => {
      uni.showToast({ title: '已复制，去微信群粘贴吧', icon: 'success' })
    },
  })
}

function onTapShareHint() {
  // H5 / 演示环境提示
  if (isMockMode && typeof uni.getSystemInfoSync === 'function') {
    const info = uni.getSystemInfoSync()
    if (info.uniPlatform === 'web' && room.value) {
      uni.showModal({
        title: '分享卡片预览',
        content: buildShareTitle(room.value, readyCount.value),
        showCancel: false,
      })
    }
  }
}

function ensureProfileThen(action: () => void) {
  if (user.value?.nickName?.trim()) {
    action()
    return
  }
  pendingActionAfterProfile = action
  profileModalVisible.value = true
}

function onProfileSaved(profile: UserProfile) {
  user.value = profile
  if (pendingActionAfterProfile) {
    const fn = pendingActionAfterProfile
    pendingActionAfterProfile = null
    fn()
  }
}

async function runStateUpdate(
  state: ActionMemberState,
  maybeNote = '',
  reminderOpt?: { reminderEnabled: boolean; remindBeforeMinutes: number; grantedQuota?: boolean },
) {
  if (!room.value || actionLoading.value) return
  actionLoading.value = true
  try {
    const res = await dataService.updateState({
      roomId: room.value._id,
      state,
      maybeNote,
      reminderEnabled: reminderOpt?.reminderEnabled,
      remindBeforeMinutes: reminderOpt?.remindBeforeMinutes,
      grantedQuota: reminderOpt?.grantedQuota,
    })
    if (res.finalState === 'waitlist' && state === 'joined') {
      uni.showToast({ title: '已满员，已加入候补队列', icon: 'none' })
    } else if (res.promotedOpenid) {
      uni.showToast({ title: '已更新，候补已自动补位', icon: 'none' })
    } else if (state === 'leave') {
      uni.showToast({ title: '已退出房间', icon: 'success' })
    } else {
      uni.showToast({ title: '状态已更新', icon: 'success' })
    }
    const fresh = await dataService.getRoomDetail(room.value._id)
    applyDetail(fresh)
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '操作失败',
      icon: 'none',
    })
  } finally {
    actionLoading.value = false
  }
}

async function onSelectState(state: ActionMemberState) {
  if (
    state === 'joined' &&
    room.value &&
    myMember.value?.state !== 'joined' &&
    myMember.value?.state !== 'waitlist' &&
    user.value?.nickName?.trim()
  ) {
    const prefMin = getPreferredRemindMinutes()
    const shouldAskSubscribe = room.value.isImmediate || prefMin > 0
    if (shouldAskSubscribe) {
      // 必须在点击手势内直接触发订阅授权；马上开的局也领 1 张券专供本场 Ready 点名
      const subRes = await requestReminderSubscribe()
      const granted = subRes === 'accept'
      await runStateUpdate(state, '', {
        reminderEnabled: !room.value.isImmediate && granted,
        remindBeforeMinutes: prefMin > 0 ? prefMin : 10,
        grantedQuota: granted,
      })
      return
    }
  }
  ensureProfileThen(() => runStateUpdate(state))
}

function openCustomRemindRow() {
  remindCustomMode.value = true
  const current = myMember.value?.remindBeforeMinutes || 20
  remindCustomDraft.value = String(Math.min(maxRemindLimit, Math.max(minRemindLimit, current)))
}

function stepCustomRemind(delta: number) {
  const raw = Number(remindCustomDraft.value)
  const base = Number.isFinite(raw) && remindCustomDraft.value.trim() !== '' ? raw : 20
  const next = Math.min(maxRemindLimit, Math.max(minRemindLimit, Math.round(base + delta)))
  remindCustomDraft.value = String(next)
}

function onCustomRemindInput(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  const val = detail && detail.value !== undefined ? detail.value : remindCustomDraft.value
  remindCustomDraft.value = String(val)
}

function onApplyCustomRemind() {
  const parsed = Number(remindCustomDraft.value)
  if (
    remindCustomDraft.value.trim() === '' ||
    !Number.isFinite(parsed) ||
    parsed < minRemindLimit ||
    parsed > maxRemindLimit
  ) {
    uni.showToast({
      title: `提醒时间需在 ${minRemindLimit}~${maxRemindLimit} 分钟之间`,
      icon: 'none',
    })
    return
  }
  const minutes = Math.round(parsed)
  remindCustomDraft.value = String(minutes)
  // 直接同步调用，确保 wx.requestSubscribeMessage 在点击手势内触发
  onSetReminderMinutes(minutes)
}

async function onSetReminderMinutes(minutes: number) {
  if (!room.value || actionLoading.value) return
  if (!(REMIND_BEFORE_OPTIONS as readonly number[]).includes(minutes) && minutes > 0) {
    remindCustomMode.value = true
    remindCustomDraft.value = String(minutes)
  } else {
    remindCustomMode.value = false
  }
  let reminderEnabled = false
  let grantedQuota = false
  if (minutes > 0) {
    const subRes = await requestReminderSubscribe()
    if (subRes === 'reject') {
      uni.showToast({ title: '你取消了微信通知授权，无法发送提醒', icon: 'none' })
      return
    }
    grantedQuota = subRes === 'accept'
    reminderEnabled = grantedQuota || subRes === 'unsupported'
  }
  savePreferredRemindMinutes(minutes)
  actionLoading.value = true
  try {
    await dataService.updateReminder({
      roomId: room.value._id,
      reminderEnabled,
      remindBeforeMinutes: minutes > 0 ? minutes : 10,
      grantedQuota,
    })
    const fresh = await dataService.getRoomDetail(room.value._id)
    applyDetail(fresh)
    uni.showToast({
      title: minutes > 0 ? `已设为提前 ${minutes} 分钟提醒` : '已关闭本场提醒',
      icon: 'none',
    })
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '设置提醒失败',
      icon: 'none',
    })
  } finally {
    actionLoading.value = false
  }
}

function openMaybeModal() {
  ensureProfileThen(() => {
    const existing = myMember.value?.maybeNote || ''
    draftMaybeNote.value = (maybeNotePresets as readonly string[]).includes(existing) ? existing : ''
    maybeModalVisible.value = true
  })
}

function pickMaybeNote(item: string) {
  draftMaybeNote.value = draftMaybeNote.value === item ? '' : item
}

function closeMaybeModal() {
  maybeModalVisible.value = false
}

function confirmMaybe() {
  maybeModalVisible.value = false
  runStateUpdate('maybe', draftMaybeNote.value)
}

function onLeaveRoom() {
  uni.showModal({
    title: '退出房间',
    content: '确定退出本场车队吗？如果你占了正式坑位，候补好友会自动补上。',
    confirmText: '退出',
    confirmColor: '#dc2626',
    success: (res) => {
      if (res.confirm) runStateUpdate('leave')
    },
  })
}

async function onStartReadyCheck() {
  if (!room.value || actionLoading.value) return
  actionLoading.value = true
  try {
    const detail = await dataService.startReadyCheck(room.value._id)
    applyDetail(detail)
    const count = detail.notifiedCount || 0
    uni.showToast({
      title: count > 0 ? `已发起点名，已微信通知 ${count} 人` : '已发起 Ready 点名',
      icon: 'none',
    })
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '发起点名失败',
      icon: 'none',
    })
  } finally {
    actionLoading.value = false
  }
}

async function onConfirmReady() {
  if (!room.value || actionLoading.value) return
  actionLoading.value = true
  try {
    await dataService.confirmReady(room.value._id)
    const detail = await dataService.getRoomDetail(room.value._id)
    applyDetail(detail)
    uni.showToast({ title: '已 Ready！', icon: 'success' })
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '确认失败',
      icon: 'none',
    })
  } finally {
    actionLoading.value = false
  }
}

function openEditModal() {
  if (!room.value) return
  editMaxPlayers.value = room.value.maxPlayers
  editCustomCountMode.value = room.value.maxPlayers > 5
  editCountDraft.value = String(room.value.maxPlayers)
  editIsImmediate.value = room.value.isImmediate
  const dt = new Date(room.value.startTime)
  editDate.value = formatDateInputValue(Number.isNaN(dt.getTime()) ? new Date() : dt)
  editTime.value = formatTimeInputValue(Number.isNaN(dt.getTime()) ? new Date() : dt)
  editNoteTags.value = (room.value.note || '')
    .split(' · ')
    .filter((t) => (roomNotePresets as readonly string[]).includes(t))
    .slice(0, maxNoteTags)
  editModalVisible.value = true
}

function toggleEditNoteTag(tag: string) {
  const idx = editNoteTags.value.indexOf(tag)
  if (idx >= 0) {
    editNoteTags.value = editNoteTags.value.filter((t) => t !== tag)
    return
  }
  if (editNoteTags.value.length >= maxNoteTags) {
    uni.showToast({ title: `最多选 ${maxNoteTags} 个标签`, icon: 'none' })
    return
  }
  editNoteTags.value = [...editNoteTags.value, tag]
}

function closeEditModal() {
  editModalVisible.value = false
}

function pickEditMaxPlayers(cnt: number) {
  if (!room.value) return
  if (cnt < room.value.joinedCount) {
    uni.showToast({ title: `当前已有 ${room.value.joinedCount} 人上车`, icon: 'none' })
    return
  }
  editCustomCountMode.value = false
  editMaxPlayers.value = cnt
  editCountDraft.value = String(cnt)
}

function enableEditCustomCount() {
  if (!room.value) return
  editCustomCountMode.value = true
  const minAllowed = Math.max(minPlayersLimit, room.value.joinedCount)
  if (editMaxPlayers.value <= 5) {
    editMaxPlayers.value = Math.max(minAllowed, 6)
  } else {
    editMaxPlayers.value = Math.max(minAllowed, Math.min(maxPlayersLimit, editMaxPlayers.value))
  }
  editCountDraft.value = String(editMaxPlayers.value)
}

function stepEditMaxPlayers(delta: number) {
  if (!room.value) return
  const minAllowed = Math.max(minPlayersLimit, room.value.joinedCount)
  const next = Math.min(maxPlayersLimit, Math.max(minAllowed, editMaxPlayers.value + delta))
  editMaxPlayers.value = next
  editCountDraft.value = String(next)
}

function onEditCountInput(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  const val = detail && detail.value !== undefined ? detail.value : editCountDraft.value
  editCountDraft.value = String(val)
  if (!room.value) return
  const parsed = Number(val)
  const minAllowed = Math.max(minPlayersLimit, room.value.joinedCount)
  if (Number.isFinite(parsed) && parsed >= minAllowed && parsed <= maxPlayersLimit) {
    editMaxPlayers.value = Math.round(parsed)
  }
}

function commitEditCount() {
  if (!room.value) return
  const minAllowed = Math.max(minPlayersLimit, room.value.joinedCount)
  const parsed = Number(editCountDraft.value)
  if (!Number.isFinite(parsed) || editCountDraft.value.trim() === '') {
    editCountDraft.value = String(editMaxPlayers.value)
    return
  }
  const clamped = Math.min(maxPlayersLimit, Math.max(minAllowed, Math.round(parsed)))
  editMaxPlayers.value = clamped
  editCountDraft.value = String(clamped)
}

function onEditDateChange(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  if (detail?.value) editDate.value = detail.value
}

function onEditTimeChange(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  if (detail?.value) editTime.value = detail.value
}

async function onSaveEdit() {
  if (!room.value || actionLoading.value) return
  if (editCustomCountMode.value) {
    const minAllowed = Math.max(minPlayersLimit, room.value.joinedCount)
    const parsed = Number(editCountDraft.value)
    if (
      editCountDraft.value.trim() === '' ||
      !Number.isFinite(parsed) ||
      parsed < minAllowed ||
      parsed > maxPlayersLimit
    ) {
      uni.showToast({
        title: `人数上限需在 ${minAllowed}~${maxPlayersLimit} 人之间`,
        icon: 'none',
      })
      return
    }
    editMaxPlayers.value = Math.round(parsed)
  }
  actionLoading.value = true
  try {
    const startTime = editIsImmediate.value
      ? new Date().toISOString()
      : parseDateTime(editDate.value, editTime.value).toISOString()
    const detail = await dataService.updateRoom({
      roomId: room.value._id,
      startTime,
      isImmediate: editIsImmediate.value,
      maxPlayers: editMaxPlayers.value,
      note: editNoteTags.value.join(' · '),
    })
    applyDetail(detail)
    editModalVisible.value = false
    uni.showToast({ title: '已更新车队信息', icon: 'success' })
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '修改失败',
      icon: 'none',
    })
  } finally {
    actionLoading.value = false
  }
}

function onCloseRoom(status: 'finished' | 'cancelled') {
  if (!room.value) return
  const title = status === 'finished' ? '结束开黑' : '解散车队'
  const content =
    status === 'finished'
      ? '将本场车队标记为已结束并移入历史局？'
      : '确定解散本场车队吗？解散后无法继续表态。'
  uni.showModal({
    title,
    content,
    confirmText: title,
    confirmColor: status === 'cancelled' ? '#dc2626' : '#1e1b4b',
    success: async (res) => {
      if (!res.confirm || !room.value) return
      try {
        await dataService.closeRoom(room.value._id, status)
        const fresh = await dataService.getRoomDetail(room.value._id)
        applyDetail(fresh)
        uni.showToast({ title: `已${title}`, icon: 'success' })
      } catch (err) {
        uni.showToast({
          title: err instanceof Error ? err.message : '操作失败',
          icon: 'none',
        })
      }
    },
  })
}

function goHome() {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 24rpx 28rpx calc(48rpx + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.state-card {
  padding: 80rpx 36rpx;
  text-align: center;
}

.state-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #374151;
}

.back-btn {
  margin-top: 32rpx;
}

.just-created-tip {
  background-color: #dcfce7;
  color: #166534;
  border: 2rpx solid #86efac;
  border-radius: 18rpx;
  padding: 16rpx 24rpx;
  font-size: 25rpx;
  font-weight: 600;
  text-align: center;
}

.hero-card {
  background: linear-gradient(155deg, #1e1b4b 0%, #312e81 100%);
  border-radius: 28rpx;
  padding: 30rpx 28rpx;
  color: #ffffff;
  box-shadow: 0 14rpx 36rpx rgba(30, 27, 75, 0.24);
}

.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.hero-top-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12rpx;
}

.room-code-pill {
  padding: 6rpx 16rpx;
  border-radius: 14rpx;
  background-color: rgba(255, 255, 255, 0.14);
  border: 2rpx solid rgba(255, 255, 255, 0.28);
  color: #e0e7ff;
  font-size: 24rpx;
  font-weight: 600;
}

.squad-badge {
  padding: 6rpx 16rpx;
  border-radius: 14rpx;
  background-color: rgba(129, 140, 248, 0.28);
  color: #e0e7ff;
  font-size: 22rpx;
  font-weight: 600;
}

.game-badge {
  padding: 8rpx 22rpx;
  border-radius: 14rpx;
  background-color: rgba(255, 255, 255, 0.16);
  font-size: 28rpx;
  font-weight: 700;
}

.status-badge {
  padding: 6rpx 18rpx;
  border-radius: 20rpx;
  font-size: 22rpx;
  font-weight: 600;
}

.status-open {
  background-color: rgba(224, 231, 255, 0.22);
  color: #e0e7ff;
}

.status-checking {
  background-color: #22c55e;
  color: #ffffff;
}

.status-finished {
  background-color: rgba(255, 255, 255, 0.18);
  color: #e5e7eb;
}

.status-cancelled {
  background-color: rgba(239, 68, 68, 0.85);
  color: #ffffff;
}

.hero-time {
  margin-top: 22rpx;
  font-size: 46rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
}

.hero-count-row {
  margin-top: 12rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 24rpx;
  color: rgba(224, 231, 255, 0.9);
}

.hero-count-strong {
  margin-left: 8rpx;
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
}

.hero-wait-text {
  color: #fcd34d;
  font-weight: 600;
}

.hero-progress-track {
  margin-top: 16rpx;
  height: 12rpx;
  border-radius: 8rpx;
  background-color: rgba(255, 255, 255, 0.18);
  overflow: hidden;
}

.hero-progress-bar {
  height: 100%;
  border-radius: 8rpx;
  background: linear-gradient(90deg, #818cf8 0%, #c7d2fe 100%);
}

.hero-progress-full {
  background: linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%);
}

.hero-progress-checking {
  background: linear-gradient(90deg, #4ade80 0%, #22c55e 100%);
}

.hero-note {
  margin-top: 20rpx;
  padding: 14rpx 20rpx;
  border-radius: 14rpx;
  background-color: rgba(255, 255, 255, 0.1);
  font-size: 26rpx;
  color: #eef2ff;
}

.invite-actions {
  margin-top: 24rpx;
  display: flex;
  gap: 16rpx;
}

.share-btn {
  height: 80rpx;
  border-radius: 40rpx;
  font-size: 28rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.invite-copy-btn {
  flex: 1.4;
  background-color: #ffffff;
  color: #1e1b4b;
}

.invite-wx-btn {
  flex: 1;
  background-color: rgba(255, 255, 255, 0.18);
  border: 2rpx solid rgba(255, 255, 255, 0.35);
  color: #ffffff;
}

.ready-banner {
  background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
  border: 2rpx solid #4ade80;
  border-radius: 24rpx;
  padding: 26rpx 28rpx;
}

.ready-banner-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ready-banner-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #15803d;
}

.ready-banner-progress {
  font-size: 26rpx;
  font-weight: 700;
  color: #166534;
}

.ready-banner-sub {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #166534;
}

.ready-cta {
  margin-top: 20rpx;
}

.section-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #1e1b4b;
}

.action-card .section-title {
  margin-bottom: 18rpx;
}

.state-btns {
  display: flex;
  gap: 14rpx;
}

.state-btn {
  flex: 1;
  padding: 18rpx 8rpx;
  border-radius: 18rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
  color: #374151;
}

.state-btn-main {
  font-size: 26rpx;
  font-weight: 700;
}

.state-btn-sub {
  font-size: 20rpx;
  opacity: 0.78;
}

.state-btn-joined {
  background-color: #dcfce7;
  border-color: #22c55e;
  color: #15803d;
}

.state-btn-waitlist {
  background-color: #fef3c7;
  border-color: #f59e0b;
  color: #b45309;
}

.state-btn-maybe {
  background-color: #e0f2fe;
  border-color: #0ea5e9;
  color: #0369a1;
}

.state-btn-declined {
  background-color: #e5e7eb;
  border-color: #9ca3af;
  color: #374151;
}

.leave-row {
  margin-top: 18rpx;
  text-align: center;
  font-size: 24rpx;
  color: #9ca3af;
}

.remind-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.remind-status-tag {
  padding: 4rpx 14rpx;
  border-radius: 14rpx;
  font-size: 21rpx;
  font-weight: 600;
}

.remind-on {
  background-color: #dcfce7;
  color: #15803d;
}

.remind-sent {
  background-color: #e0f2fe;
  color: #0369a1;
}

.remind-off {
  background-color: #f3f4f6;
  color: #6b7280;
}

.remind-option-row {
  margin-top: 16rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.remind-option-chip {
  padding: 10rpx 18rpx;
  border-radius: 16rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  font-size: 23rpx;
  font-weight: 600;
  color: #374151;
}

.remind-option-active {
  background-color: #dcfce7;
  border-color: #22c55e;
  color: #15803d;
}

.remind-option-off {
  background-color: #f3f4f6;
  border-color: #d1d5db;
  color: #6b7280;
}

.remind-custom-row {
  margin-top: 16rpx;
}

.remind-apply-btn {
  height: 64rpx;
  padding: 0 32rpx;
  border-radius: 32rpx;
  background-color: #16a34a;
  color: #ffffff;
  font-size: 25rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18rpx;
}

.list-count {
  font-size: 24rpx;
  color: #6b7280;
  font-weight: 600;
}

.waitlist-count {
  color: #b45309;
}

.member-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.member-row {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.wait-rank {
  width: 44rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: #b45309;
  text-align: center;
  flex-shrink: 0;
}

.member-avatar {
  width: 72rpx;
  height: 72rpx;
  border-radius: 36rpx;
  background-color: #eef2ff;
  flex-shrink: 0;
}

.member-avatar-text {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #4338ca 0%, #312e81 100%);
  color: #ffffff;
  font-size: 28rpx;
  font-weight: 700;
}

.member-info {
  flex: 1;
  min-width: 0;
}

.member-name-row {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.member-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-sub {
  margin-top: 2rpx;
  font-size: 23rpx;
  color: #6b7280;
}

.tag-host {
  padding: 2rpx 10rpx;
  border-radius: 8rpx;
  background-color: #fef3c7;
  color: #b45309;
  font-size: 20rpx;
  font-weight: 600;
  flex-shrink: 0;
}

.tag-me {
  padding: 2rpx 10rpx;
  border-radius: 8rpx;
  background-color: #eef2ff;
  color: #4338ca;
  font-size: 20rpx;
  font-weight: 600;
  flex-shrink: 0;
}

.member-ready-tag {
  padding: 6rpx 16rpx;
  border-radius: 16rpx;
  font-size: 22rpx;
  font-weight: 600;
  flex-shrink: 0;
}

.is-ready {
  background-color: #dcfce7;
  color: #15803d;
}

.not-ready {
  background-color: #fef3c7;
  color: #b45309;
}

.empty-slot {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 12rpx 0;
}

.empty-slot-circle {
  width: 72rpx;
  height: 72rpx;
  border-radius: 36rpx;
  border: 2rpx dashed #cbd5e1;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  flex-shrink: 0;
}

.empty-slot-text {
  font-size: 25rpx;
  color: #94a3b8;
}

.declined-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.declined-chip {
  padding: 8rpx 20rpx;
  border-radius: 18rpx;
  background-color: #f3f4f6;
  color: #6b7280;
  font-size: 24rpx;
}

.host-card .section-title {
  margin-bottom: 18rpx;
}

.host-ready-btn {
  margin-bottom: 18rpx;
}

.host-btn-row {
  display: flex;
  gap: 14rpx;
}

.host-btn-item {
  flex: 1;
}

.ended-card {
  text-align: center;
}

.ended-text {
  font-size: 26rpx;
  color: #6b7280;
  margin-bottom: 20rpx;
}

.ended-btn {
  width: 100%;
}

.modal-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(15, 23, 42, 0.56);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 96rpx 40rpx 40rpx;
  z-index: 999;
}

.modal-panel {
  width: 100%;
  max-height: calc(100vh - 160rpx);
  overflow-y: auto;
  background-color: #ffffff;
  border-radius: 28rpx;
  padding: 36rpx 32rpx 32rpx;
}

.modal-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #1e1b4b;
  text-align: center;
}

.modal-subtitle {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #6b7280;
  text-align: center;
}

.modal-input {
  margin-top: 24rpx;
}

.modal-chips {
  margin-top: 24rpx;
}

.preset-chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
}

.preset-chip {
  padding: 12rpx 20rpx;
  border-radius: 16rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  font-size: 24rpx;
  font-weight: 600;
  color: #374151;
}

.preset-chip-active {
  background-color: #eef2ff;
  border-color: #4338ca;
  color: #312e81;
}

.field {
  margin-top: 24rpx;
}

.field-label {
  font-size: 24rpx;
  color: #4b5563;
  margin-bottom: 10rpx;
}

.field-input {
  height: 84rpx;
  padding: 0 24rpx;
  background-color: #f4f6fb;
  border-radius: 16rpx;
  font-size: 28rpx;
  color: #111827;
}

.input-placeholder {
  color: #9ca3af;
}

.count-row {
  display: flex;
  gap: 12rpx;
}

.count-chip {
  flex: 1;
  height: 70rpx;
  border-radius: 14rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
}

.count-chip-active {
  background-color: #1e1b4b;
  border-color: #1e1b4b;
  color: #ffffff;
}

.count-chip-disabled {
  opacity: 0.4;
}

.stepper-wrap {
  margin-top: 16rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  flex-wrap: wrap;
}

.stepper {
  display: flex;
  align-items: center;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  border-radius: 14rpx;
  overflow: hidden;
}

.stepper-btn {
  width: 64rpx;
  height: 62rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  font-weight: 600;
  color: #1e1b4b;
}

.stepper-input {
  width: 88rpx;
  height: 62rpx;
  text-align: center;
  font-size: 28rpx;
  font-weight: 700;
  color: #1e1b4b;
  background-color: #ffffff;
  border-left: 2rpx solid #e5e7eb;
  border-right: 2rpx solid #e5e7eb;
}

.stepper-hint {
  font-size: 22rpx;
  color: #6b7280;
}

.edit-time-toggle {
  display: flex;
  gap: 14rpx;
}

.toggle-pill {
  flex: 1;
  height: 68rpx;
  border-radius: 14rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
}

.toggle-pill-active {
  background-color: #eef2ff;
  border-color: #4338ca;
  color: #312e81;
}

.edit-pickers {
  margin-top: 14rpx;
  display: flex;
  gap: 14rpx;
}

.edit-pickers picker {
  flex: 1;
}

.picker-mini {
  height: 72rpx;
  border-radius: 14rpx;
  background-color: #f4f6fb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  font-weight: 600;
  color: #1e1b4b;
}

.modal-actions {
  margin-top: 32rpx;
  display: flex;
  gap: 20rpx;
}

.action-half {
  flex: 1;
}
</style>
