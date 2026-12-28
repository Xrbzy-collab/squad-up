<template>
  <view class="page">
    <!-- 顶部名片区 -->
    <view class="hero">
      <view class="hero-top">
        <view class="user-card" @tap="profileModalVisible = true">
          <image v-if="user?.avatarUrl" class="user-avatar" :src="user.avatarUrl" mode="aspectFill" />
          <view v-else class="user-avatar user-avatar-text">{{ userInitial }}</view>
          <view class="user-meta">
            <view class="user-name">{{ user?.nickName || '点击设置开黑昵称' }}</view>
            <view class="user-sub">点击修改头像和称呼</view>
          </view>
        </view>

        <view v-if="demoMode" class="demo-badge" @tap="onTapDemoBadge">演示模式</view>
      </view>

      <view class="tabs">
        <view
          class="tab-item"
          :class="{ 'tab-item-active': currentTab === 'active' }"
          @tap="switchTab('active')"
        >
          进行中 ({{ filteredActiveRooms.length }})
        </view>
        <view
          class="tab-item"
          :class="{ 'tab-item-active': currentTab === 'history' }"
          @tap="switchTab('history')"
        >
          历史局 ({{ filteredHistoryRooms.length }})
        </view>
      </view>
    </view>

    <!-- 固定开黑小队栏 -->
    <view class="squad-bar-wrap">
      <view v-if="squads.length === 0" class="squad-empty-card card">
        <view class="squad-empty-info">
          <view class="squad-empty-title">固定开黑小队</view>
          <view class="squad-empty-sub">加入一次后，朋友发车直接在这看到</view>
        </view>
        <view class="squad-empty-actions">
          <button class="sq-btn sq-btn-light" @tap="openSquadModal('join')">输口令</button>
          <button class="sq-btn sq-btn-dark" @tap="openSquadModal('create')">建小队</button>
        </view>
      </view>

      <scroll-view v-else class="squad-scroll" scroll-x show-scrollbar="false">
        <view class="squad-pills">
          <view
            class="squad-pill"
            :class="{ 'squad-pill-active': !selectedSquadId }"
            @tap="selectSquad('')"
          >
            全部
          </view>
          <view
            v-for="sq in squads"
            :key="sq._id"
            class="squad-pill"
            :class="{ 'squad-pill-active': selectedSquadId === sq._id }"
            @tap="selectSquad(sq._id)"
          >
            {{ sq.name }}
          </view>
          <view class="squad-pill squad-pill-manage" @tap="openSquadModal('list')">
            + 管理小队
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 输入房间号进房 -->
    <view class="join-bar-wrap">
      <view class="join-bar card">
        <input
          v-model="joinCode"
          class="join-input"
          type="number"
          :maxlength="4"
          :cursor-spacing="80"
          :adjust-position="true"
          confirm-type="go"
          placeholder="输入 4 位房间号上车（如 8392）"
          placeholder-class="join-placeholder"
          @confirm="onJoinByCode"
        />
        <button class="join-btn" :disabled="joiningByCode" @tap="onJoinByCode">
          {{ joiningByCode ? '查找中' : '进房' }}
        </button>
      </view>
    </view>

    <!-- 列表区 -->
    <view :key="listAnimKey" class="list-wrap list-fade-in">
      <view v-if="loading && displayedRooms.length === 0" class="empty-card card">
        <view class="empty-title">加载车队中...</view>
      </view>

      <view v-else-if="displayedRooms.length === 0" class="empty-card card">
        <image class="empty-logo" src="/static/logo.png" mode="aspectFit" />
        <view class="empty-title">
          {{ currentTab === 'active' ? '还没有进行中的车队' : '暂时没有历史开黑记录' }}
        </view>
        <view class="empty-desc">
          {{
            currentTab === 'active'
              ? '点下方「发起约局」喊朋友上车，或者等朋友发群卡片进来'
              : '结束或解散的局会保存在这里，最多展示最近 20 场'
          }}
        </view>
      </view>

      <view
        v-for="item in displayedRooms"
        :key="item.room._id"
        class="room-card card"
        :class="{ 'room-card-checking': item.room.status === 'checking' }"
        @tap="goRoom(item.room._id)"
      >
        <view class="room-top">
          <view class="room-badges">
            <view class="game-pill">{{ item.room.gameName }}</view>
            <view class="status-pill" :class="`status-${item.room.status}`">
              {{ statusLabel(item.room.status) }}
            </view>
            <view v-if="isHost(item.room)" class="host-pill">我发起</view>
            <view v-if="item.room.squadName" class="squad-tag">{{ item.room.squadName }}</view>
            <view v-if="item.room.roomCode" class="code-pill">#{{ item.room.roomCode }}</view>
          </view>
          <view v-if="item.myMember" class="my-state-pill" :class="`state-${item.myMember.state}`">
            {{ myStateText(item) }}
          </view>
        </view>

        <view class="room-main">
          <view class="room-time">{{ timeLabel(item.room) }}</view>
          <view class="room-count">
            <text class="count-num" :class="{ 'count-full': item.room.joinedCount >= item.room.maxPlayers }">
              {{ item.room.joinedCount }}/{{ item.room.maxPlayers }}
            </text>
            <text v-if="item.room.waitlistOrder.length > 0" class="waitlist-hint">
              · 候补 {{ item.room.waitlistOrder.length }}
            </text>
          </view>
        </view>

        <view class="progress-track">
          <view
            class="progress-bar"
            :class="{
              'progress-bar-full': item.room.joinedCount >= item.room.maxPlayers,
              'progress-bar-checking': item.room.status === 'checking',
            }"
            :style="{ width: progressPercent(item.room) }"
          />
        </view>

        <view v-if="item.room.note" class="room-note">{{ item.room.note }}</view>

        <view class="room-footer">
          <text class="room-host">房主：{{ item.room.hostName }}</text>
          <text class="room-enter">进入房间 →</text>
        </view>
      </view>
    </view>

    <!-- 悬浮剪贴板口令轻提示条（底部按钮上方，不挤压列表） -->
    <view v-if="detectedInvite" class="invite-float-wrap">
      <view
        class="invite-banner card"
        :class="detectedInvite.type === 'squad' ? 'invite-banner-squad' : 'invite-banner-room'"
      >
        <view class="invite-banner-main">
          <view class="invite-banner-top">
            <view
              class="invite-badge"
              :class="detectedInvite.type === 'squad' ? 'badge-squad' : 'badge-room'"
            >
              {{ detectedInvite.type === 'squad' ? '小队邀请' : '开黑房间' }}
            </view>
            <text class="invite-banner-title">{{ detectedInviteTitle }}</text>
          </view>
          <view class="invite-banner-sub">{{ detectedInviteSubCompact }}</view>
        </view>
        <view class="invite-banner-actions">
          <button
            class="invite-cta"
            :class="detectedInvite.type === 'squad' ? 'invite-cta-squad' : 'invite-cta-room'"
            :disabled="handlingInvite"
            @tap="confirmDetectedInvite"
          >
            {{
              handlingInvite
                ? '...'
                : detectedInvite.type === 'squad'
                  ? '加入'
                  : '进房'
            }}
          </button>
          <view class="invite-close" @tap="dismissDetectedInvite">×</view>
        </view>
      </view>
    </view>

    <!-- 底部固定按钮 -->
    <view class="bottom-bar safe-bottom">
      <button class="btn-primary" hover-class="btn-primary-active" @tap="goCreate">
        + 发起约局
      </button>
    </view>

    <ProfileModal
      v-model:visible="profileModalVisible"
      :initial-name="user?.nickName || ''"
      :initial-avatar="user?.avatarUrl || ''"
      @saved="onProfileSaved"
    />

    <SquadModal
      v-model:visible="squadModalVisible"
      :squads="squads"
      :initial-tab="squadModalTab"
      :user-nick-name="user?.nickName || ''"
      @changed="onSquadChanged"
      @require-profile="onSquadRequireProfile"
    />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import ProfileModal from '@/components/ProfileModal.vue'
import SquadModal from '@/components/SquadModal.vue'
import { MEMBER_STATE_LABEL_MAP, STATUS_LABEL_MAP } from '@/config/app'
import { dataService, isMockMode } from '@/services/dataService'
import type { Room, RoomWithMyState, Squad, UserProfile } from '@/types/squad'
import { formatRoomTime } from '@/utils/time'
import {
  consumeForegroundCheck,
  isClipboardHandled,
  markClipboardHandled,
  parseInviteFromText,
  readClipboardText,
} from '@/utils/clipboard'

const demoMode = isMockMode
const user = ref<UserProfile | null>(null)
const squads = ref<Squad[]>([])
const selectedSquadId = ref('')
const allActiveRooms = ref<RoomWithMyState[]>([])
const allHistoryRooms = ref<RoomWithMyState[]>([])
const currentTab = ref<'active' | 'history'>('active')
const loading = ref(false)
const profileModalVisible = ref(false)
const squadModalVisible = ref(false)
const squadModalTab = ref<'list' | 'join' | 'create'>('list')
const joinCode = ref('')
const joiningByCode = ref(false)
const listAnimKey = ref(0)
let loadSeq = 0
let checkingClipboard = false
let pendingActionAfterProfile: (() => void) | null = null

type DetectedInvite =
  | { type: 'squad'; code: string; squad: Squad }
  | { type: 'room'; code: string; room: Room }

const detectedInvite = ref<DetectedInvite | null>(null)
const handlingInvite = ref(false)

const detectedInviteTitle = computed(() => {
  const item = detectedInvite.value
  if (!item) return ''
  if (item.type === 'squad') {
    return `加入「${item.squad.name}」`
  }
  return `【${item.room.gameName}】${formatRoomTime(item.room.startTime, item.room.isImmediate)}`
})

const detectedInviteSubCompact = computed(() => {
  const item = detectedInvite.value
  if (!item) return ''
  if (item.type === 'squad') {
    return `口令 ${item.squad.inviteCode} · ${item.squad.memberCount} 人`
  }
  const notePart = item.room.note ? ` · ${item.room.note}` : ''
  return `房间号 ${item.room.roomCode} · ${item.room.joinedCount}/${item.room.maxPlayers}${notePart}`
})

const filteredActiveRooms = computed(() => {
  if (!selectedSquadId.value) return allActiveRooms.value
  return allActiveRooms.value.filter((item) => item.room.squadId === selectedSquadId.value)
})

const filteredHistoryRooms = computed(() => {
  if (!selectedSquadId.value) return allHistoryRooms.value
  return allHistoryRooms.value.filter((item) => item.room.squadId === selectedSquadId.value)
})

const displayedRooms = computed(() =>
  currentTab.value === 'active' ? filteredActiveRooms.value : filteredHistoryRooms.value,
)

const userInitial = computed(() => {
  const name = user.value?.nickName?.trim() || ''
  return name ? name.slice(0, 1).toUpperCase() : 'R'
})

function statusLabel(status: string): string {
  return STATUS_LABEL_MAP[status] || status
}

function timeLabel(room: Room): string {
  return formatRoomTime(room.startTime, room.isImmediate)
}

function isHost(room: Room): boolean {
  return Boolean(user.value && room.hostOpenid === user.value._id)
}

function myStateText(item: RoomWithMyState): string {
  const member = item.myMember
  if (!member) return ''
  if (
    item.room.status === 'checking' &&
    member.state === 'joined' &&
    item.room.readyCheckRound > 0
  ) {
    return member.readyRound === item.room.readyCheckRound ? '已 Ready' : '待点名'
  }
  return MEMBER_STATE_LABEL_MAP[member.state] || member.state
}

function progressPercent(room: Room): string {
  const ratio = Math.min(1, Math.max(0, room.joinedCount / Math.max(1, room.maxPlayers)))
  return `${Math.round(ratio * 100)}%`
}

function mergeRoomsBySquad(
  existing: RoomWithMyState[],
  incoming: RoomWithMyState[],
  squadId: string,
): RoomWithMyState[] {
  if (!squadId) return incoming
  const others = existing.filter((item) => item.room.squadId !== squadId)
  return [...others, ...incoming]
}

async function refreshRoomsSilently(squadId?: string) {
  const seq = ++loadSeq
  try {
    const list = await dataService.listMyRooms(squadId || undefined)
    if (seq !== loadSeq) return
    const nextActive = squadId
      ? mergeRoomsBySquad(allActiveRooms.value, list.active, squadId)
      : list.active
    const nextHistory = squadId
      ? mergeRoomsBySquad(allHistoryRooms.value, list.history, squadId)
      : list.history
    allActiveRooms.value = nextActive.sort((a, b) => {
      if (a.room.isImmediate !== b.room.isImmediate) return a.room.isImmediate ? -1 : 1
      return new Date(a.room.startTime).getTime() - new Date(b.room.startTime).getTime()
    })
    allHistoryRooms.value = nextHistory
      .sort((a, b) => new Date(b.room.updatedAt).getTime() - new Date(a.room.updatedAt).getTime())
      .slice(0, 40)
  } catch {
    // silent background refresh
  }
}

async function loadData(showLoader = true) {
  const hasExisting = allActiveRooms.value.length > 0 || allHistoryRooms.value.length > 0
  if (showLoader && !hasExisting) {
    loading.value = true
  }
  const seq = ++loadSeq
  try {
    const [me, mySquads, list] = await Promise.all([
      dataService.getCurrentUser(),
      dataService.listMySquads(),
      dataService.listMyRooms(),
    ])
    if (seq !== loadSeq) return
    user.value = me
    squads.value = mySquads
    if (selectedSquadId.value && !mySquads.some((s) => s._id === selectedSquadId.value)) {
      selectedSquadId.value = ''
    }
    allActiveRooms.value = list.active
    allHistoryRooms.value = list.history
  } catch (err) {
    if (showLoader && !hasExisting) {
      uni.showToast({
        title: err instanceof Error ? err.message : '加载失败',
        icon: 'none',
      })
    }
  } finally {
    if (seq === loadSeq) {
      loading.value = false
    }
  }
}

function selectSquad(squadId: string) {
  if (selectedSquadId.value === squadId) return
  selectedSquadId.value = squadId
  listAnimKey.value += 1
  // 0ms 本地瞬切，后台静默同步最新数据
  refreshRoomsSilently(squadId || undefined)
}

function switchTab(tab: 'active' | 'history') {
  if (currentTab.value === tab) return
  currentTab.value = tab
  listAnimKey.value += 1
}

function openSquadModal(tab: 'list' | 'join' | 'create') {
  squadModalTab.value = tab
  squadModalVisible.value = true
}

function onSquadChanged(nextSquadId?: string) {
  if (typeof nextSquadId === 'string') {
    selectedSquadId.value = nextSquadId
  }
  loadData()
}

function onSquadRequireProfile() {
  uni.showToast({ title: '请先设置开黑昵称', icon: 'none' })
  profileModalVisible.value = true
}

async function checkClipboardInvite() {
  if (checkingClipboard) return
  if (!consumeForegroundCheck()) return
  if (profileModalVisible.value || squadModalVisible.value || detectedInvite.value) return
  checkingClipboard = true
  try {
    const text = await readClipboardText()
    const parsed = parseInviteFromText(text)
    if (!parsed) return
    if (isClipboardHandled(parsed.type, parsed.code)) return
    if (profileModalVisible.value || squadModalVisible.value || detectedInvite.value) return

    if (parsed.type === 'squad') {
      if (squads.value.some((s) => s.inviteCode === parsed.code)) {
        markClipboardHandled('squad', parsed.code)
        return
      }
      const squad = await dataService.findSquadByCode(parsed.code)
      if (!squad) {
        markClipboardHandled('squad', parsed.code)
        return
      }
      detectedInvite.value = { type: 'squad', code: parsed.code, squad }
      return
    }

    const room = await dataService.findRoomByCode(parsed.code)
    if (!room || room.status === 'finished' || room.status === 'cancelled') {
      markClipboardHandled('room', parsed.code)
      return
    }
    detectedInvite.value = { type: 'room', code: parsed.code, room }
  } catch {
    // 静默忽略剪贴板识别异常
  } finally {
    checkingClipboard = false
  }
}

function dismissDetectedInvite() {
  const item = detectedInvite.value
  if (item) {
    markClipboardHandled(item.type, item.code)
  }
  detectedInvite.value = null
}

async function performJoinDetectedSquad(squad: Squad) {
  handlingInvite.value = true
  try {
    const res = await dataService.joinSquadByCode(squad.inviteCode)
    markClipboardHandled('squad', squad.inviteCode)
    detectedInvite.value = null
    selectedSquadId.value = res.squad._id
    uni.showToast({
      title: res.alreadyMember ? `你已在「${res.squad.name}」中` : `已加入「${res.squad.name}」`,
      icon: 'success',
    })
    await loadData(false)
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '加入小队失败',
      icon: 'none',
    })
  } finally {
    handlingInvite.value = false
  }
}

async function confirmDetectedInvite() {
  const item = detectedInvite.value
  if (!item || handlingInvite.value) return
  if (item.type === 'room') {
    markClipboardHandled('room', item.code)
    detectedInvite.value = null
    goRoom(item.room._id)
    return
  }
  if (!user.value?.nickName?.trim()) {
    const targetSquad = item.squad
    detectedInvite.value = null
    pendingActionAfterProfile = () => {
      performJoinDetectedSquad(targetSquad)
    }
    uni.showToast({ title: '请先设置开黑昵称', icon: 'none' })
    profileModalVisible.value = true
    return
  }
  await performJoinDetectedSquad(item.squad)
}

onShow(async () => {
  await loadData(false)
  checkClipboardInvite()
})

onPullDownRefresh(async () => {
  await loadData(true)
  uni.stopPullDownRefresh()
})

function goCreate() {
  const query = selectedSquadId.value ? `?squadId=${selectedSquadId.value}` : ''
  uni.navigateTo({ url: `/pages/create/index${query}` })
}

function goRoom(roomId: string) {
  uni.navigateTo({ url: `/pages/room/index?id=${roomId}` })
}

async function onJoinByCode() {
  if (joiningByCode.value) return
  const code = joinCode.value.trim()
  if (!/^\d{4}$/.test(code)) {
    uni.showToast({ title: '请输入 4 位数字房间号', icon: 'none' })
    return
  }
  joiningByCode.value = true
  try {
    const found = await dataService.findRoomByCode(code)
    if (!found) {
      uni.showToast({ title: `未找到房间号 ${code}`, icon: 'none' })
      return
    }
    joinCode.value = ''
    goRoom(found._id)
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '查找房间失败',
      icon: 'none',
    })
  } finally {
    joiningByCode.value = false
  }
}

function onProfileSaved(profile: UserProfile) {
  user.value = profile
  if (pendingActionAfterProfile) {
    const fn = pendingActionAfterProfile
    pendingActionAfterProfile = null
    fn()
    return
  }
  loadData()
}

function onTapDemoBadge() {
  uni.showModal({
    title: '演示模式',
    content: '当前使用本地 Mock 数据，无需开通云开发即可体验全流程。是否重置演示车队数据？',
    confirmText: '重置数据',
    cancelText: '知道了',
    success: async (res) => {
      if (res.confirm) {
        await dataService.resetDemoData()
        await loadData()
        uni.showToast({ title: '已重置演示数据', icon: 'success' })
      }
    },
  })
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding-bottom: calc(156rpx + env(safe-area-inset-bottom));
}

.hero {
  background: linear-gradient(160deg, #1e1b4b 0%, #312e81 100%);
  padding: 28rpx 32rpx 24rpx;
  color: #ffffff;
  border-bottom-left-radius: 36rpx;
  border-bottom-right-radius: 36rpx;
}

.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.user-card {
  display: flex;
  align-items: center;
  gap: 20rpx;
  flex: 1;
  min-width: 0;
}

.user-avatar {
  width: 84rpx;
  height: 84rpx;
  border-radius: 42rpx;
  border: 3rpx solid rgba(255, 255, 255, 0.35);
  background-color: #4338ca;
  flex-shrink: 0;
}

.user-avatar-text {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  font-weight: 700;
  color: #ffffff;
}

.user-meta {
  min-width: 0;
}

.user-name {
  font-size: 32rpx;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-sub {
  margin-top: 2rpx;
  font-size: 22rpx;
  color: rgba(224, 231, 255, 0.8);
}

.demo-badge {
  padding: 8rpx 18rpx;
  border-radius: 24rpx;
  background-color: rgba(34, 197, 94, 0.22);
  border: 2rpx solid rgba(74, 222, 128, 0.55);
  color: #bbf7d0;
  font-size: 22rpx;
  font-weight: 600;
  flex-shrink: 0;
}

.tabs {
  margin-top: 28rpx;
  display: flex;
  background-color: rgba(255, 255, 255, 0.12);
  border-radius: 20rpx;
  padding: 6rpx;
}

.tab-item {
  flex: 1;
  height: 68rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  color: rgba(224, 231, 255, 0.85);
  font-weight: 500;
  transition: background-color 0.22s ease, color 0.22s ease;
}

.tab-item-active {
  background-color: #ffffff;
  color: #1e1b4b;
  font-weight: 700;
}

.squad-bar-wrap {
  padding: 20rpx 28rpx 0;
}

.squad-empty-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  padding: 18rpx 22rpx;
}

.squad-empty-info {
  flex: 1;
  min-width: 0;
}

.squad-empty-title {
  font-size: 26rpx;
  font-weight: 700;
  color: #1e1b4b;
}

.squad-empty-sub {
  margin-top: 2rpx;
  font-size: 21rpx;
  color: #6b7280;
}

.squad-empty-actions {
  display: flex;
  gap: 10rpx;
  flex-shrink: 0;
}

.sq-btn {
  height: 58rpx;
  padding: 0 20rpx;
  border-radius: 29rpx;
  font-size: 23rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sq-btn-light {
  background-color: #eef2ff;
  color: #312e81;
}

.sq-btn-dark {
  background-color: #1e1b4b;
  color: #ffffff;
}

.squad-scroll {
  width: 100%;
  white-space: nowrap;
}

.squad-pills {
  display: inline-flex;
  align-items: center;
  gap: 12rpx;
  padding-bottom: 4rpx;
}

.squad-pill {
  display: inline-flex;
  align-items: center;
  height: 60rpx;
  padding: 0 24rpx;
  border-radius: 30rpx;
  background-color: #ffffff;
  color: #374151;
  font-size: 24rpx;
  font-weight: 600;
  border: 2rpx solid #e5e7eb;
  flex-shrink: 0;
  transition: background-color 0.22s ease, color 0.22s ease, border-color 0.22s ease,
    transform 0.16s ease;
}

.squad-pill:active {
  transform: scale(0.95);
}

.squad-pill-active {
  background-color: #1e1b4b;
  border-color: #1e1b4b;
  color: #ffffff;
}

.squad-pill-manage {
  background-color: #eef2ff;
  border-color: #c7d2fe;
  color: #4338ca;
}

.join-bar-wrap {
  padding: 16rpx 28rpx 0;
}

.join-bar {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 14rpx 16rpx 14rpx 24rpx;
}

.join-input {
  flex: 1;
  height: 68rpx;
  font-size: 28rpx;
  color: #111827;
}

.join-placeholder {
  color: #9ca3af;
  font-size: 26rpx;
}

.join-btn {
  flex-shrink: 0;
  height: 68rpx;
  padding: 0 32rpx;
  border-radius: 34rpx;
  background-color: #1e1b4b;
  color: #ffffff;
  font-size: 26rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

.list-wrap {
  padding: 20rpx 28rpx 24rpx;
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.list-fade-in {
  animation: fadeSlideIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes fadeSlideIn {
  from {
    opacity: 0;
    transform: translateY(10rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 72rpx 40rpx;
  text-align: center;
}

.empty-logo {
  width: 120rpx;
  height: 120rpx;
  border-radius: 28rpx;
  margin-bottom: 24rpx;
}

.empty-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1f2937;
}

.empty-desc {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #6b7280;
}

.room-card {
  border: 2rpx solid transparent;
}

.room-card-checking {
  border-color: #86efac;
  background: linear-gradient(180deg, #f0fdf4 0%, #ffffff 34%);
}

.room-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.room-badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10rpx;
}

.game-pill {
  padding: 6rpx 18rpx;
  border-radius: 12rpx;
  background-color: #1e1b4b;
  color: #ffffff;
  font-size: 24rpx;
  font-weight: 700;
}

.status-pill {
  padding: 4rpx 14rpx;
  border-radius: 10rpx;
  font-size: 22rpx;
  font-weight: 600;
}

.status-open {
  background-color: #eef2ff;
  color: #4338ca;
}

.status-checking {
  background-color: #dcfce7;
  color: #15803d;
}

.status-finished {
  background-color: #f3f4f6;
  color: #6b7280;
}

.status-cancelled {
  background-color: #fee2e2;
  color: #b91c1c;
}

.host-pill {
  padding: 4rpx 12rpx;
  border-radius: 10rpx;
  background-color: #fef3c7;
  color: #b45309;
  font-size: 20rpx;
  font-weight: 600;
}

.squad-tag {
  padding: 4rpx 12rpx;
  border-radius: 10rpx;
  background-color: #e0e7ff;
  color: #3730a3;
  font-size: 20rpx;
  font-weight: 600;
}

.code-pill {
  padding: 4rpx 12rpx;
  border-radius: 10rpx;
  background-color: #f3f4f6;
  color: #4b5563;
  font-size: 20rpx;
  font-weight: 600;
}

.my-state-pill {
  font-size: 22rpx;
  font-weight: 600;
  padding: 4rpx 14rpx;
  border-radius: 20rpx;
  flex-shrink: 0;
}

.state-joined {
  background-color: #dcfce7;
  color: #15803d;
}

.state-waitlist {
  background-color: #fef3c7;
  color: #b45309;
}

.state-maybe {
  background-color: #e0f2fe;
  color: #0369a1;
}

.state-declined {
  background-color: #f3f4f6;
  color: #6b7280;
}

.room-main {
  margin-top: 20rpx;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.room-time {
  font-size: 36rpx;
  font-weight: 700;
  color: #111827;
}

.room-count {
  display: flex;
  align-items: baseline;
}

.count-num {
  font-size: 32rpx;
  font-weight: 700;
  color: #312e81;
}

.count-full {
  color: #d97706;
}

.waitlist-hint {
  margin-left: 6rpx;
  font-size: 24rpx;
  color: #b45309;
  font-weight: 600;
}

.progress-track {
  margin-top: 14rpx;
  height: 10rpx;
  border-radius: 6rpx;
  background-color: #eef2ff;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  border-radius: 6rpx;
  background: linear-gradient(90deg, #4f46e5 0%, #312e81 100%);
}

.progress-bar-full {
  background: linear-gradient(90deg, #f59e0b 0%, #d97706 100%);
}

.progress-bar-checking {
  background: linear-gradient(90deg, #22c55e 0%, #16a34a 100%);
}

.room-note {
  margin-top: 16rpx;
  font-size: 26rpx;
  color: #4b5563;
}

.room-footer {
  margin-top: 18rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.room-host {
  font-size: 24rpx;
  color: #6b7280;
}

.room-enter {
  font-size: 24rpx;
  font-weight: 600;
  color: #312e81;
}

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20rpx 32rpx 28rpx;
  background: linear-gradient(180deg, rgba(244, 246, 251, 0) 0%, #f4f6fb 28%);
}

.invite-float-wrap {
  position: fixed;
  left: 28rpx;
  right: 28rpx;
  bottom: calc(136rpx + env(safe-area-inset-bottom));
  z-index: 90;
  animation: bannerSlideUp 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes bannerSlideUp {
  from {
    opacity: 0;
    transform: translateY(18rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.invite-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  padding: 18rpx 16rpx 18rpx 22rpx;
  border: 2rpx solid transparent;
  box-shadow: 0 14rpx 36rpx rgba(30, 27, 75, 0.16);
}

.invite-banner-squad {
  background: linear-gradient(135deg, #eef2ff 0%, #ffffff 65%);
  border-color: #c7d2fe;
}

.invite-banner-room {
  background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 65%);
  border-color: #86efac;
}

.invite-banner-main {
  flex: 1;
  min-width: 0;
}

.invite-banner-top {
  display: flex;
  align-items: center;
  gap: 10rpx;
  min-width: 0;
}

.invite-badge {
  padding: 2rpx 12rpx;
  border-radius: 10rpx;
  font-size: 20rpx;
  font-weight: 700;
  flex-shrink: 0;
}

.badge-squad {
  background-color: #e0e7ff;
  color: #3730a3;
}

.badge-room {
  background-color: #dcfce7;
  color: #15803d;
}

.invite-banner-title {
  font-size: 26rpx;
  font-weight: 700;
  color: #1e1b4b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.invite-banner-sub {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #4b5563;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.invite-banner-actions {
  display: flex;
  align-items: center;
  gap: 8rpx;
  flex-shrink: 0;
}

.invite-cta {
  height: 58rpx;
  padding: 0 24rpx;
  border-radius: 29rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.invite-cta-squad {
  background-color: #1e1b4b;
}

.invite-cta-room {
  background-color: #16a34a;
}

.invite-close {
  width: 48rpx;
  height: 48rpx;
  line-height: 44rpx;
  text-align: center;
  font-size: 34rpx;
  color: #9ca3af;
}
</style>
