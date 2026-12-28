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
          @tap="currentTab = 'active'"
        >
          进行中 ({{ activeRooms.length }})
        </view>
        <view
          class="tab-item"
          :class="{ 'tab-item-active': currentTab === 'history' }"
          @tap="currentTab = 'history'"
        >
          历史局 ({{ historyRooms.length }})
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
    <view class="list-wrap">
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

const demoMode = isMockMode
const user = ref<UserProfile | null>(null)
const squads = ref<Squad[]>([])
const selectedSquadId = ref('')
const activeRooms = ref<RoomWithMyState[]>([])
const historyRooms = ref<RoomWithMyState[]>([])
const currentTab = ref<'active' | 'history'>('active')
const loading = ref(false)
const profileModalVisible = ref(false)
const squadModalVisible = ref(false)
const squadModalTab = ref<'list' | 'join' | 'create'>('list')
const joinCode = ref('')
const joiningByCode = ref(false)

const displayedRooms = computed(() =>
  currentTab.value === 'active' ? activeRooms.value : historyRooms.value,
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

async function loadData() {
  loading.value = true
  try {
    const [me, mySquads] = await Promise.all([
      dataService.getCurrentUser(),
      dataService.listMySquads(),
    ])
    user.value = me
    squads.value = mySquads
    if (selectedSquadId.value && !mySquads.some((s) => s._id === selectedSquadId.value)) {
      selectedSquadId.value = ''
    }
    const list = await dataService.listMyRooms(selectedSquadId.value || undefined)
    activeRooms.value = list.active
    historyRooms.value = list.history
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '加载失败',
      icon: 'none',
    })
  } finally {
    loading.value = false
  }
}

async function selectSquad(squadId: string) {
  if (selectedSquadId.value === squadId) return
  selectedSquadId.value = squadId
  loading.value = true
  try {
    const list = await dataService.listMyRooms(squadId || undefined)
    activeRooms.value = list.active
    historyRooms.value = list.history
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '筛选失败',
      icon: 'none',
    })
  } finally {
    loading.value = false
  }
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

onShow(() => {
  loadData()
})

onPullDownRefresh(async () => {
  await loadData()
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
</style>
