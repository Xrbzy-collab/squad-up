<template>
  <view class="page">
    <!-- 游戏选择 -->
    <view class="section card">
      <view class="section-head">
        <view class="section-title">玩什么</view>
        <view class="manage-link" @tap="openAddGameModal">+ 添加游戏</view>
      </view>
      <view class="chip-grid">
        <view
          v-for="game in allGames"
          :key="game.id"
          class="game-chip"
          :class="{ 'game-chip-active': selectedGameName === game.name }"
          @tap="selectGame(game)"
        >
          <text class="chip-name">{{ game.name }}</text>
          <text class="chip-size">{{ game.defaultSize }}人</text>
          <text
            v-if="!game.isPreset"
            class="chip-delete"
            @tap.stop="confirmDeleteGame(game)"
          >
            ×
          </text>
        </view>
      </view>
    </view>

    <!-- 时间选择 -->
    <view class="section card">
      <view class="section-title">几点开</view>
      <view class="chip-grid time-grid">
        <view
          v-for="opt in quickTimeOptions"
          :key="opt.key"
          class="time-chip"
          :class="{ 'time-chip-active': selectedTimeKey === opt.key }"
          @tap="selectedTimeKey = opt.key"
        >
          <text>{{ opt.label }}</text>
        </view>
        <view
          class="time-chip"
          :class="{ 'time-chip-active': selectedTimeKey === 'custom' }"
          @tap="selectedTimeKey = 'custom'"
        >
          <text>自定义</text>
        </view>
      </view>

      <view v-if="selectedTimeKey === 'custom'" class="custom-time-row">
        <picker mode="date" :value="customDate" :start="todayStr" @change="onDateChange">
          <view class="picker-box">
            <text class="picker-label">日期</text>
            <text class="picker-value">{{ customDate }}</text>
          </view>
        </picker>
        <picker mode="time" :value="customTime" @change="onTimeChange">
          <view class="picker-box">
            <text class="picker-label">时间</text>
            <text class="picker-value">{{ customTime }}</text>
          </view>
        </picker>
      </view>
    </view>

    <!-- 人数上限 -->
    <view class="section card">
      <view class="section-title">几人车</view>
      <view class="count-row">
        <view
          v-for="cnt in quickPlayerCounts"
          :key="cnt"
          class="count-chip"
          :class="{ 'count-chip-active': maxPlayers === cnt }"
          @tap="maxPlayers = cnt"
        >
          <text class="count-chip-num">{{ cnt }}</text>
          <text class="count-chip-unit">人</text>
        </view>
      </view>
    </view>

    <!-- 发到哪个小队 -->
    <view v-if="squads.length > 0" class="section card">
      <view class="section-title">发到哪个小队</view>
      <view class="chip-grid">
        <view
          v-for="sq in squads"
          :key="sq._id"
          class="squad-select-chip"
          :class="{ 'squad-select-chip-active': selectedSquadId === sq._id }"
          @tap="selectedSquadId = sq._id"
        >
          {{ sq.name }}
        </view>
        <view
          class="squad-select-chip"
          :class="{ 'squad-select-chip-active': !selectedSquadId }"
          @tap="selectedSquadId = ''"
        >
          不绑定小队
        </view>
      </view>
    </view>

    <!-- 备注 -->
    <view class="section card">
      <view class="section-head">
        <view class="section-title">一句话备注</view>
        <text class="text-subtle note-counter">{{ note.length }}/{{ maxNoteLength }}</text>
      </view>
      <textarea
        v-model="note"
        class="note-input"
        :maxlength="maxNoteLength"
        placeholder="例如：机密摸金缺一个 / 大乱斗娱乐别压力"
        placeholder-class="input-placeholder"
      />
    </view>

    <!-- 底部发车按钮 -->
    <view class="bottom-bar safe-bottom">
      <button class="btn-primary" :disabled="submitting" @tap="onSubmit">
        {{ submitting ? '发车中...' : `发起「${selectedGameName}」车队` }}
      </button>
    </view>

    <!-- 添加自定义游戏弹窗 -->
    <view v-if="addGameVisible" class="modal-mask" @tap="addGameVisible = false">
      <view class="modal-panel" @tap.stop>
        <view class="modal-title">添加新游戏</view>
        <view class="modal-subtitle">会保存到你的个人游戏列表，下次发车可直接选</view>

        <view class="field">
          <view class="field-label">游戏名称</view>
          <input
            v-model="newGameName"
            class="field-input"
            :maxlength="maxGameNameLength"
            placeholder="例如：CS2、王者、APEX、永劫"
            placeholder-class="input-placeholder"
          />
        </view>

        <view class="field">
          <view class="field-label">默认人数（2~5 人）</view>
          <view class="count-row modal-count-row">
            <view
              v-for="cnt in quickPlayerCounts"
              :key="cnt"
              class="count-chip"
              :class="{ 'count-chip-active': newGameSize === cnt }"
              @tap="newGameSize = cnt"
            >
              <text class="count-chip-num">{{ cnt }}</text>
              <text class="count-chip-unit">人</text>
            </view>
          </view>
        </view>

        <view class="modal-actions">
          <button class="btn-ghost action-half" @tap="addGameVisible = false">取消</button>
          <button class="btn-primary action-half" :disabled="addingGame" @tap="onConfirmAddGame">
            {{ addingGame ? '添加中...' : '添加' }}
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
import { onLoad } from '@dcloudio/uni-app'
import ProfileModal from '@/components/ProfileModal.vue'
import {
  MAX_GAME_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  PRESET_GAMES,
  QUICK_PLAYER_COUNTS,
} from '@/config/app'
import { dataService } from '@/services/dataService'
import type { GameOption, Squad, UserProfile } from '@/types/squad'
import {
  buildQuickTimeOptions,
  formatDateInputValue,
  formatTimeInputValue,
  parseDateTime,
} from '@/utils/time'

const quickPlayerCounts = QUICK_PLAYER_COUNTS
const maxNoteLength = MAX_NOTE_LENGTH
const maxGameNameLength = MAX_GAME_NAME_LENGTH

const user = ref<UserProfile | null>(null)
const squads = ref<Squad[]>([])
const selectedSquadId = ref('')
const selectedGameName = ref(PRESET_GAMES[0].name)
const maxPlayers = ref(PRESET_GAMES[0].defaultSize)
const quickTimeOptions = ref(buildQuickTimeOptions())
const selectedTimeKey = ref(quickTimeOptions.value[2]?.key || 'now')

const defaultCustomDate = new Date(Date.now() + 60 * 60 * 1000)
const todayStr = formatDateInputValue(new Date())
const customDate = ref(formatDateInputValue(defaultCustomDate))
const customTime = ref(formatTimeInputValue(defaultCustomDate))
const note = ref('')

const submitting = ref(false)
const addGameVisible = ref(false)
const newGameName = ref('')
const newGameSize = ref(5)
const addingGame = ref(false)
const profileModalVisible = ref(false)
let pendingSubmitAfterProfile = false

const allGames = computed<GameOption[]>(() => {
  const custom: GameOption[] = (user.value?.customGames || []).map((g) => ({
    id: g.id,
    name: g.name,
    defaultSize: g.defaultSize,
    isPreset: false,
  }))
  return [...PRESET_GAMES, ...custom]
})

onLoad(async (options) => {
  const preSquadId = (options as Record<string, string | undefined>)?.squadId || ''
  try {
    const [me, mySquads] = await Promise.all([
      dataService.getCurrentUser(),
      dataService.listMySquads(),
    ])
    user.value = me
    squads.value = mySquads
    if (preSquadId && mySquads.some((s) => s._id === preSquadId)) {
      selectedSquadId.value = preSquadId
    } else if (mySquads.length > 0) {
      selectedSquadId.value = mySquads[0]._id
    }
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '用户信息加载失败',
      icon: 'none',
    })
  }
})

function selectGame(game: GameOption) {
  selectedGameName.value = game.name
  maxPlayers.value = game.defaultSize
}

function openAddGameModal() {
  newGameName.value = ''
  newGameSize.value = 5
  addGameVisible.value = true
}

async function onConfirmAddGame() {
  if (addingGame.value) return
  const name = newGameName.value.trim()
  if (!name) {
    uni.showToast({ title: '请输入游戏名称', icon: 'none' })
    return
  }
  addingGame.value = true
  try {
    const updated = await dataService.addCustomGame({
      name,
      defaultSize: newGameSize.value,
    })
    user.value = updated
    selectedGameName.value = name
    maxPlayers.value = newGameSize.value
    addGameVisible.value = false
    uni.showToast({ title: `已添加 ${name}`, icon: 'success' })
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '添加失败',
      icon: 'none',
    })
  } finally {
    addingGame.value = false
  }
}

function confirmDeleteGame(game: GameOption) {
  uni.showModal({
    title: '删除自定义游戏',
    content: `确定从你的列表中删除「${game.name}」吗？（不会影响已创建的房间）`,
    confirmText: '删除',
    confirmColor: '#dc2626',
    success: async (res) => {
      if (!res.confirm) return
      try {
        user.value = await dataService.removeCustomGame(game.id)
        if (selectedGameName.value === game.name) {
          selectGame(PRESET_GAMES[0])
        }
        uni.showToast({ title: '已删除', icon: 'success' })
      } catch (err) {
        uni.showToast({
          title: err instanceof Error ? err.message : '删除失败',
          icon: 'none',
        })
      }
    },
  })
}

function onDateChange(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  if (detail?.value) customDate.value = detail.value
}

function onTimeChange(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  if (detail?.value) customTime.value = detail.value
}

function resolveStartTime(): { isImmediate: boolean; startTime: string } {
  if (selectedTimeKey.value === 'custom') {
    const dt = parseDateTime(customDate.value, customTime.value)
    return {
      isImmediate: false,
      startTime: dt.toISOString(),
    }
  }
  const picked = quickTimeOptions.value.find((o) => o.key === selectedTimeKey.value)
  if (!picked || picked.isImmediate) {
    return { isImmediate: true, startTime: new Date().toISOString() }
  }
  return { isImmediate: false, startTime: picked.startTime }
}

async function onSubmit() {
  if (submitting.value) return
  if (!user.value?.nickName?.trim()) {
    pendingSubmitAfterProfile = true
    profileModalVisible.value = true
    return
  }
  submitting.value = true
  try {
    const { isImmediate, startTime } = resolveStartTime()
    const room = await dataService.createRoom({
      gameName: selectedGameName.value,
      startTime,
      isImmediate,
      maxPlayers: maxPlayers.value,
      note: note.value,
      squadId: selectedSquadId.value || undefined,
    })
    uni.redirectTo({ url: `/pages/room/index?id=${room._id}&justCreated=1` })
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '发起失败',
      icon: 'none',
    })
  } finally {
    submitting.value = false
  }
}

function onProfileSaved(profile: UserProfile) {
  user.value = profile
  if (pendingSubmitAfterProfile) {
    pendingSubmitAfterProfile = false
    onSubmit()
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 24rpx 28rpx calc(160rpx + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #1e1b4b;
  margin-bottom: 18rpx;
}

.section-head .section-title {
  margin-bottom: 0;
}

.manage-link {
  font-size: 26rpx;
  font-weight: 600;
  color: #4338ca;
  padding: 6rpx 14rpx;
  border-radius: 16rpx;
  background-color: #eef2ff;
}

.chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.game-chip {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 24rpx;
  border-radius: 18rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  color: #1f2937;
}

.game-chip-active {
  background-color: #1e1b4b;
  border-color: #1e1b4b;
  color: #ffffff;
}

.chip-name {
  font-size: 28rpx;
  font-weight: 600;
}

.chip-size {
  font-size: 22rpx;
  opacity: 0.72;
}

.chip-delete {
  margin-left: 4rpx;
  padding: 0 6rpx;
  font-size: 28rpx;
  line-height: 1;
  opacity: 0.7;
}

.time-chip {
  padding: 16rpx 24rpx;
  border-radius: 18rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
}

.time-chip-active {
  background-color: #eef2ff;
  border-color: #4338ca;
  color: #312e81;
}

.custom-time-row {
  margin-top: 20rpx;
  display: flex;
  gap: 18rpx;
}

.custom-time-row picker {
  flex: 1;
}

.picker-box {
  background-color: #f4f6fb;
  border-radius: 16rpx;
  padding: 18rpx 22rpx;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.picker-label {
  font-size: 22rpx;
  color: #6b7280;
}

.picker-value {
  font-size: 28rpx;
  font-weight: 600;
  color: #1e1b4b;
}

.count-row {
  display: flex;
  gap: 16rpx;
}

.count-chip {
  flex: 1;
  height: 92rpx;
  border-radius: 18rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  display: flex;
  align-items: baseline;
  justify-content: center;
  padding-top: 24rpx;
  color: #374151;
}

.count-chip-active {
  background-color: #1e1b4b;
  border-color: #1e1b4b;
  color: #ffffff;
}

.count-chip-num {
  font-size: 36rpx;
  font-weight: 700;
  line-height: 1;
}

.count-chip-unit {
  margin-left: 4rpx;
  font-size: 22rpx;
  opacity: 0.8;
}

.squad-select-chip {
  padding: 14rpx 22rpx;
  border-radius: 18rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
}

.squad-select-chip-active {
  background-color: #eef2ff;
  border-color: #4338ca;
  color: #312e81;
}

.note-counter {
  font-size: 22rpx;
}

.note-input {
  width: 100%;
  height: 148rpx;
  background-color: #f4f6fb;
  border-radius: 16rpx;
  padding: 20rpx 22rpx;
  font-size: 28rpx;
  color: #111827;
}

.input-placeholder {
  color: #9ca3af;
}

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20rpx 32rpx 28rpx;
  background: linear-gradient(180deg, rgba(244, 246, 251, 0) 0%, #f4f6fb 28%);
}

.modal-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(15, 23, 42, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx;
  z-index: 999;
}

.modal-panel {
  width: 100%;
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

.field {
  margin-top: 26rpx;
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

.modal-count-row {
  margin-top: 4rpx;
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
