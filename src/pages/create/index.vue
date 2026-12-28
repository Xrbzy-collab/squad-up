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
          <text v-if="user?.defaultGameName === game.name" class="chip-default-tag">默认</text>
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

      <!-- 开黑前微信提醒 -->
      <view v-if="selectedTimeKey !== 'now'" class="remind-section">
        <view class="remind-row">
          <view class="remind-label">
            开黑前微信提醒
            <text v-if="remindMinutes > 0" class="remind-current">（提前{{ remindMinutes }}分）</text>
          </view>
          <view class="remind-chips">
            <view
              v-for="m in remindBeforeOptions"
              :key="m"
              class="remind-chip"
              :class="{ 'remind-chip-active': !remindCustomMode && remindMinutes === m }"
              @tap="pickRemindMinutes(m)"
            >
              {{ m }}分
            </view>
            <view
              class="remind-chip"
              :class="{ 'remind-chip-active': remindCustomMode }"
              @tap="enableCustomRemind"
            >
              自定义
            </view>
            <view
              class="remind-chip"
              :class="{ 'remind-chip-active': !remindCustomMode && remindMinutes === 0 }"
              @tap="pickRemindMinutes(0)"
            >
              关
            </view>
          </view>
        </view>
        <view v-if="remindCustomMode" class="stepper-wrap remind-stepper-wrap">
          <view class="stepper">
            <view class="stepper-btn" @tap="stepRemindMinutes(-5)">−</view>
            <input
              v-model="remindDraft"
              class="stepper-input"
              type="number"
              :maxlength="3"
              :cursor-spacing="100"
              @input="onRemindInput"
              @blur="commitRemindDraft"
            />
            <view class="stepper-btn" @tap="stepRemindMinutes(5)">+</view>
          </view>
          <text class="stepper-hint">提前 {{ minRemindLimit }}~{{ maxRemindLimit }} 分钟</text>
        </view>
      </view>
    </view>

    <!-- 人数上限 -->
    <view class="section card">
      <view class="section-head">
        <view class="section-title">几人车</view>
        <view v-if="isCurrentDefault" class="default-saved-label">当前默认</view>
        <view v-else class="save-default-pill" @tap="onSaveAsDefault">
          {{ savingDefault ? '保存中...' : '设为我的默认' }}
        </view>
      </view>
      <view class="count-row">
        <view
          v-for="cnt in quickPlayerCounts"
          :key="cnt"
          class="count-chip"
          :class="{ 'count-chip-active': !customCountMode && maxPlayers === cnt }"
          @tap="selectQuickCount(cnt)"
        >
          <text class="count-chip-num">{{ cnt }}</text>
          <text class="count-chip-unit">人</text>
        </view>
        <view
          class="count-chip count-chip-custom"
          :class="{ 'count-chip-active': customCountMode }"
          @tap="enableCustomCount"
        >
          <text class="count-chip-custom-text">自定义</text>
        </view>
      </view>

      <view v-if="customCountMode" class="stepper-wrap">
        <view class="stepper">
          <view class="stepper-btn" @tap="stepMaxPlayers(-1)">−</view>
          <input
            v-model="customCountDraft"
            class="stepper-input"
            type="number"
            :maxlength="2"
            @input="onCustomCountInput"
            @blur="commitCustomCount"
          />
          <view class="stepper-btn" @tap="stepMaxPlayers(1)">+</view>
        </view>
        <text class="stepper-hint">支持 {{ minPlayersLimit }}~{{ maxPlayersLimit }} 人（适合内战 / 多人联机）</text>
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

    <!-- 车队标签 -->
    <view class="section card">
      <view class="section-head">
        <view class="section-title">车队标签</view>
        <text class="text-subtle note-counter">{{ selectedNoteTags.length }}/{{ maxNoteTags }}（可选）</text>
      </view>
      <view class="chip-grid">
        <view
          v-for="tag in roomNotePresets"
          :key="tag"
          class="note-tag-chip"
          :class="{ 'note-tag-chip-active': selectedNoteTags.includes(tag) }"
          @tap="toggleNoteTag(tag)"
        >
          {{ tag }}
        </view>
      </view>
    </view>

    <!-- 底部发车按钮 -->
    <view class="bottom-bar safe-bottom">
      <button class="btn-primary" :disabled="submitting" @tap="onSubmit">
        {{ submitting ? '发车中...' : `发起「${selectedGameName}」车队` }}
      </button>
    </view>

    <!-- 添加游戏弹窗（预设目录勾选，避免自由输入） -->
    <view v-if="addGameVisible" class="modal-mask" @tap="closeAddGameModal">
      <view class="modal-panel" @tap.stop>
        <view class="modal-title">添加新游戏</view>
        <view class="modal-subtitle">从常用列表中选择添加，下次发车可直接点选</view>

        <view class="field">
          <view class="field-label">选择游戏 / 活动</view>
          <scroll-view class="catalog-scroll" scroll-y>
            <view class="catalog-grid">
              <view
                v-for="item in extraGameCatalog"
                :key="item.name"
                class="catalog-chip"
                :class="{
                  'catalog-chip-active': newGameName === item.name,
                  'catalog-chip-added': isGameAlreadyAdded(item.name),
                }"
                @tap="pickCatalogGame(item)"
              >
                <text class="catalog-chip-name">{{ item.name }}</text>
                <text v-if="isGameAlreadyAdded(item.name)" class="catalog-chip-sub">已添加</text>
                <text v-else class="catalog-chip-sub">{{ item.defaultSize }}人</text>
              </view>
            </view>
          </scroll-view>
          <view v-if="availableCatalogCount === 0" class="catalog-empty">
            所有预设游戏都已添加
          </view>
        </view>

        <view class="field">
          <view class="field-label">默认人数（{{ minPlayersLimit }}~{{ maxPlayersLimit }} 人）</view>
          <view class="count-row modal-count-row">
            <view
              v-for="cnt in quickPlayerCounts"
              :key="cnt"
              class="count-chip"
              :class="{ 'count-chip-active': !newGameCustomMode && newGameSize === cnt }"
              @tap="selectNewGameQuickCount(cnt)"
            >
              <text class="count-chip-num">{{ cnt }}</text>
              <text class="count-chip-unit">人</text>
            </view>
            <view
              class="count-chip count-chip-custom"
              :class="{ 'count-chip-active': newGameCustomMode }"
              @tap="enableNewGameCustomCount"
            >
              <text class="count-chip-custom-text">自定义</text>
            </view>
          </view>
          <view v-if="newGameCustomMode" class="stepper-wrap">
            <view class="stepper">
              <view class="stepper-btn" @tap="stepNewGameSize(-1)">−</view>
              <input
                v-model="newGameSizeDraft"
                class="stepper-input"
                type="number"
                :maxlength="2"
                :adjust-position="false"
                @input="onNewGameCountInput"
                @blur="commitNewGameCount"
              />
              <view class="stepper-btn" @tap="stepNewGameSize(1)">+</view>
            </view>
            <text class="stepper-hint">输入 {{ minPlayersLimit }}~{{ maxPlayersLimit }} 之间</text>
          </view>
        </view>

        <view class="modal-actions">
          <button class="btn-ghost action-half" @tap="closeAddGameModal">取消</button>
          <button
            class="btn-primary action-half"
            :disabled="addingGame || !newGameName || availableCatalogCount === 0"
            @tap="onConfirmAddGame"
          >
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
  EXTRA_GAME_CATALOG,
  MAX_PLAYERS,
  MAX_REMIND_BEFORE_MINUTES,
  MAX_ROOM_NOTE_TAGS,
  MIN_PLAYERS,
  MIN_REMIND_BEFORE_MINUTES,
  PRESET_GAMES,
  QUICK_PLAYER_COUNTS,
  REMIND_BEFORE_OPTIONS,
  ROOM_NOTE_PRESETS,
} from '@/config/app'
import { dataService } from '@/services/dataService'
import type { GameOption, Squad, UserProfile } from '@/types/squad'
import {
  buildQuickTimeOptions,
  formatDateInputValue,
  formatTimeInputValue,
  parseDateTime,
} from '@/utils/time'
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
const extraGameCatalog = EXTRA_GAME_CATALOG
const roomNotePresets = ROOM_NOTE_PRESETS
const maxNoteTags = MAX_ROOM_NOTE_TAGS
const initialRemind = getPreferredRemindMinutes()
const remindMinutes = ref(initialRemind)
const remindCustomMode = ref(
  initialRemind > 0 && !(REMIND_BEFORE_OPTIONS as readonly number[]).includes(initialRemind),
)
const remindDraft = ref(String(initialRemind > 0 ? initialRemind : 20))

const DEFAULTS_CACHE_KEY = 'ready_lema_create_defaults_v1'

interface CachedDefaults {
  defaultGameName: string
  defaultPlayers: number
  gameSizeOverrides?: Record<string, number>
}

const user = ref<UserProfile | null>(null)
const squads = ref<Squad[]>([])
const selectedSquadId = ref('')
const selectedGameName = ref(PRESET_GAMES[0].name)
const maxPlayers = ref(PRESET_GAMES[0].defaultSize)
const customCountMode = ref(false)
const customCountDraft = ref(String(PRESET_GAMES[0].defaultSize))
const savingDefault = ref(false)
const cachedDefaults = ref<CachedDefaults | null>(null)
const quickTimeOptions = ref(buildQuickTimeOptions())
const selectedTimeKey = ref(quickTimeOptions.value[2]?.key || 'now')

const defaultCustomDate = new Date(Date.now() + 60 * 60 * 1000)
const todayStr = formatDateInputValue(new Date())
const customDate = ref(formatDateInputValue(defaultCustomDate))
const customTime = ref(formatTimeInputValue(defaultCustomDate))
const selectedNoteTags = ref<string[]>([])

const submitting = ref(false)
const addGameVisible = ref(false)
const newGameName = ref('')
const newGameSize = ref(5)
const newGameCustomMode = ref(false)
const newGameSizeDraft = ref('5')
const addingGame = ref(false)
const profileModalVisible = ref(false)
let pendingSubmitAfterProfile = false

const allGames = computed<GameOption[]>(() => {
  const overrides = user.value?.gameSizeOverrides || cachedDefaults.value?.gameSizeOverrides || {}
  const preset: GameOption[] = PRESET_GAMES.map((g) => ({
    ...g,
    defaultSize: overrides[g.name] ? clampPlayers(overrides[g.name]) : g.defaultSize,
  }))
  const custom: GameOption[] = (user.value?.customGames || []).map((g) => ({
    id: g.id,
    name: g.name,
    defaultSize: overrides[g.name] ? clampPlayers(overrides[g.name]) : clampPlayers(g.defaultSize),
    isPreset: false,
  }))
  return [...preset, ...custom]
})

const isCurrentDefault = computed(() => {
  const defGame = user.value?.defaultGameName || cachedDefaults.value?.defaultGameName || ''
  const defCount = user.value?.defaultPlayers || cachedDefaults.value?.defaultPlayers || 0
  return defGame === selectedGameName.value && defCount === maxPlayers.value
})

const availableCatalogCount = computed(
  () => extraGameCatalog.filter((item) => !isGameAlreadyAdded(item.name)).length,
)

function isGameAlreadyAdded(name: string): boolean {
  return allGames.value.some((g) => g.name === name)
}

function toggleNoteTag(tag: string) {
  const idx = selectedNoteTags.value.indexOf(tag)
  if (idx >= 0) {
    selectedNoteTags.value = selectedNoteTags.value.filter((t) => t !== tag)
    return
  }
  if (selectedNoteTags.value.length >= maxNoteTags) {
    uni.showToast({ title: `最多选 ${maxNoteTags} 个标签`, icon: 'none' })
    return
  }
  selectedNoteTags.value = [...selectedNoteTags.value, tag]
}

function pickCatalogGame(item: { name: string; defaultSize: number }) {
  if (isGameAlreadyAdded(item.name)) return
  newGameName.value = item.name
  const clamped = clampPlayers(item.defaultSize)
  newGameSize.value = clamped
  newGameCustomMode.value = clamped > 5
  newGameSizeDraft.value = String(clamped)
}

function loadCachedDefaults(): CachedDefaults | null {
  try {
    const raw = uni.getStorageSync(DEFAULTS_CACHE_KEY)
    if (raw && typeof raw === 'object' && raw.defaultGameName) {
      return raw as CachedDefaults
    }
  } catch {
    // ignore storage errors
  }
  return null
}

function persistCachedDefaults(profile: UserProfile) {
  if (!profile.defaultGameName || !profile.defaultPlayers) {
    try {
      uni.removeStorageSync(DEFAULTS_CACHE_KEY)
    } catch {
      // ignore
    }
    cachedDefaults.value = null
    return
  }
  const next: CachedDefaults = {
    defaultGameName: profile.defaultGameName,
    defaultPlayers: clampPlayers(profile.defaultPlayers),
    gameSizeOverrides: profile.gameSizeOverrides || {},
  }
  cachedDefaults.value = next
  try {
    uni.setStorageSync(DEFAULTS_CACHE_KEY, next)
  } catch {
    // ignore
  }
}

function applyDefaultsSelection(gameName: string, players: number) {
  const matched = allGames.value.find((g) => g.name === gameName)
  if (!matched) return
  selectedGameName.value = matched.name
  const nextCount = players > 0 ? clampPlayers(players) : matched.defaultSize
  maxPlayers.value = nextCount
  customCountMode.value = nextCount > 5
  customCountDraft.value = String(nextCount)
}

onLoad(async (options) => {
  // 0ms 本地缓存预填
  const localDef = loadCachedDefaults()
  if (localDef) {
    cachedDefaults.value = localDef
    applyDefaultsSelection(localDef.defaultGameName, localDef.defaultPlayers)
  }

  const preSquadId = (options as Record<string, string | undefined>)?.squadId || ''
  try {
    const [me, mySquads] = await Promise.all([
      dataService.getCurrentUser(),
      dataService.listMySquads(),
    ])
    user.value = me
    if (me.defaultGameName && me.defaultPlayers) {
      persistCachedDefaults(me)
      applyDefaultsSelection(me.defaultGameName, me.defaultPlayers)
    }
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

async function onSaveAsDefault() {
  if (savingDefault.value) return
  if (customCountMode.value) {
    const parsed = Number(customCountDraft.value)
    if (
      customCountDraft.value.trim() === '' ||
      !Number.isFinite(parsed) ||
      parsed < minPlayersLimit ||
      parsed > maxPlayersLimit
    ) {
      uni.showToast({
        title: `人数上限需在 ${minPlayersLimit}~${maxPlayersLimit} 人之间`,
        icon: 'none',
      })
      return
    }
    maxPlayers.value = Math.round(parsed)
  }
  savingDefault.value = true
  try {
    const updated = await dataService.setUserDefaults({
      defaultGameName: selectedGameName.value,
      defaultPlayers: maxPlayers.value,
    })
    user.value = updated
    persistCachedDefaults(updated)
    uni.showToast({
      title: `已设为默认：${selectedGameName.value} · ${maxPlayers.value}人`,
      icon: 'none',
    })
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '保存默认失败',
      icon: 'none',
    })
  } finally {
    savingDefault.value = false
  }
}

function clampPlayers(val: number): number {
  return Math.min(maxPlayersLimit, Math.max(minPlayersLimit, Math.round(val)))
}

function selectQuickCount(cnt: number) {
  customCountMode.value = false
  maxPlayers.value = cnt
  customCountDraft.value = String(cnt)
}

function enableCustomCount() {
  customCountMode.value = true
  if (maxPlayers.value <= 5) {
    maxPlayers.value = 6
  }
  customCountDraft.value = String(maxPlayers.value)
}

function stepMaxPlayers(delta: number) {
  const next = clampPlayers(maxPlayers.value + delta)
  maxPlayers.value = next
  customCountDraft.value = String(next)
}

function onCustomCountInput(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  const val = detail && detail.value !== undefined ? detail.value : customCountDraft.value
  customCountDraft.value = String(val)
  const parsed = Number(val)
  if (Number.isFinite(parsed) && parsed >= minPlayersLimit && parsed <= maxPlayersLimit) {
    maxPlayers.value = Math.round(parsed)
  }
}

function commitCustomCount(): boolean {
  const parsed = Number(customCountDraft.value)
  if (!Number.isFinite(parsed) || customCountDraft.value.trim() === '') {
    customCountDraft.value = String(maxPlayers.value)
    return false
  }
  const clamped = clampPlayers(parsed)
  maxPlayers.value = clamped
  customCountDraft.value = String(clamped)
  return true
}

function selectNewGameQuickCount(cnt: number) {
  newGameCustomMode.value = false
  newGameSize.value = cnt
  newGameSizeDraft.value = String(cnt)
}

function enableNewGameCustomCount() {
  newGameCustomMode.value = true
  if (newGameSize.value <= 5) {
    newGameSize.value = 6
  }
  newGameSizeDraft.value = String(newGameSize.value)
}

function stepNewGameSize(delta: number) {
  const next = clampPlayers(newGameSize.value + delta)
  newGameSize.value = next
  newGameSizeDraft.value = String(next)
}

function onNewGameCountInput(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  const val = detail && detail.value !== undefined ? detail.value : newGameSizeDraft.value
  newGameSizeDraft.value = String(val)
  const parsed = Number(val)
  if (Number.isFinite(parsed) && parsed >= minPlayersLimit && parsed <= maxPlayersLimit) {
    newGameSize.value = Math.round(parsed)
  }
}

function commitNewGameCount() {
  const parsed = Number(newGameSizeDraft.value)
  if (!Number.isFinite(parsed) || newGameSizeDraft.value.trim() === '') {
    newGameSizeDraft.value = String(newGameSize.value)
    return
  }
  const clamped = clampPlayers(parsed)
  newGameSize.value = clamped
  newGameSizeDraft.value = String(clamped)
}

function selectGame(game: GameOption) {
  selectedGameName.value = game.name
  maxPlayers.value = clampPlayers(game.defaultSize)
  customCountMode.value = maxPlayers.value > 5
  customCountDraft.value = String(maxPlayers.value)
}

function openAddGameModal() {
  const firstAvailable = extraGameCatalog.find((item) => !isGameAlreadyAdded(item.name))
  if (firstAvailable) {
    const clamped = clampPlayers(firstAvailable.defaultSize)
    newGameName.value = firstAvailable.name
    newGameSize.value = clamped
    newGameCustomMode.value = clamped > 5
    newGameSizeDraft.value = String(clamped)
  } else {
    newGameName.value = ''
    newGameSize.value = 5
    newGameCustomMode.value = false
    newGameSizeDraft.value = '5'
  }
  addGameVisible.value = true
}

function closeAddGameModal() {
  addGameVisible.value = false
}

async function onConfirmAddGame() {
  if (addingGame.value) return
  const name = newGameName.value.trim()
  if (!name) {
    uni.showToast({ title: '请先选择一个游戏', icon: 'none' })
    return
  }
  if (isGameAlreadyAdded(name)) {
    uni.showToast({ title: '该游戏已在你的列表中', icon: 'none' })
    return
  }
  if (newGameCustomMode.value) {
    commitNewGameCount()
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
    customCountMode.value = newGameSize.value > 5
    customCountDraft.value = String(newGameSize.value)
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
        persistCachedDefaults(user.value)
        if (selectedGameName.value === game.name) {
          selectGame(allGames.value[0] || PRESET_GAMES[0])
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

function clampRemind(val: number): number {
  return Math.min(maxRemindLimit, Math.max(minRemindLimit, Math.round(val)))
}

function pickRemindMinutes(minutes: number) {
  remindCustomMode.value = false
  remindMinutes.value = minutes
  if (minutes > 0) {
    remindDraft.value = String(minutes)
  }
  savePreferredRemindMinutes(minutes)
}

function enableCustomRemind() {
  remindCustomMode.value = true
  const base = remindMinutes.value > 0 ? clampRemind(remindMinutes.value) : 20
  remindMinutes.value = base
  remindDraft.value = String(base)
  savePreferredRemindMinutes(base)
}

function stepRemindMinutes(delta: number) {
  const next = clampRemind(remindMinutes.value + delta)
  remindMinutes.value = next
  remindDraft.value = String(next)
  savePreferredRemindMinutes(next)
}

function onRemindInput(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  const val = detail && detail.value !== undefined ? detail.value : remindDraft.value
  remindDraft.value = String(val)
  const parsed = Number(val)
  if (Number.isFinite(parsed) && parsed >= minRemindLimit && parsed <= maxRemindLimit) {
    remindMinutes.value = Math.round(parsed)
  }
}

function commitRemindDraft() {
  const parsed = Number(remindDraft.value)
  if (!Number.isFinite(parsed) || remindDraft.value.trim() === '') {
    remindDraft.value = String(remindMinutes.value > 0 ? remindMinutes.value : 20)
    return
  }
  const clamped = clampRemind(parsed)
  remindMinutes.value = clamped
  remindDraft.value = String(clamped)
  savePreferredRemindMinutes(clamped)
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
  if (customCountMode.value) {
    const parsed = Number(customCountDraft.value)
    if (
      customCountDraft.value.trim() === '' ||
      !Number.isFinite(parsed) ||
      parsed < minPlayersLimit ||
      parsed > maxPlayersLimit
    ) {
      uni.showToast({
        title: `人数上限需在 ${minPlayersLimit}~${maxPlayersLimit} 人之间`,
        icon: 'none',
      })
      return
    }
    maxPlayers.value = Math.round(parsed)
  }
  if (remindCustomMode.value && selectedTimeKey.value !== 'now') {
    commitRemindDraft()
  }
  if (!user.value?.nickName?.trim()) {
    pendingSubmitAfterProfile = true
    profileModalVisible.value = true
    return
  }

  const { isImmediate, startTime } = resolveStartTime()
  let reminderEnabled = false
  // 必须在用户点击手势内同步触发订阅授权（前置不能有 await）
  if (!isImmediate && remindMinutes.value > 0) {
    const subRes = await requestReminderSubscribe()
    reminderEnabled = subRes === 'accept'
  }

  submitting.value = true
  try {
    const room = await dataService.createRoom({
      gameName: selectedGameName.value,
      startTime,
      isImmediate,
      maxPlayers: maxPlayers.value,
      note: selectedNoteTags.value.join(' · '),
      squadId: selectedSquadId.value || undefined,
      reminderEnabled,
      remindBeforeMinutes: remindMinutes.value > 0 ? remindMinutes.value : 10,
      grantedQuota: reminderEnabled,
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
  padding: 24rpx 28rpx calc(230rpx + env(safe-area-inset-bottom));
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

.chip-default-tag {
  padding: 2rpx 8rpx;
  border-radius: 8rpx;
  background-color: rgba(34, 197, 94, 0.18);
  color: #15803d;
  font-size: 18rpx;
  font-weight: 700;
}

.game-chip-active .chip-default-tag {
  background-color: rgba(74, 222, 128, 0.28);
  color: #bbf7d0;
}

.save-default-pill {
  font-size: 23rpx;
  font-weight: 600;
  color: #4338ca;
  padding: 6rpx 16rpx;
  border-radius: 16rpx;
  background-color: #eef2ff;
}

.default-saved-label {
  font-size: 23rpx;
  font-weight: 600;
  color: #15803d;
  padding: 6rpx 16rpx;
  border-radius: 16rpx;
  background-color: #dcfce7;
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

.remind-section {
  margin-top: 22rpx;
  padding-top: 18rpx;
  border-top: 1rpx solid #f1f5f9;
}

.remind-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  flex-wrap: wrap;
}

.remind-label {
  font-size: 24rpx;
  font-weight: 600;
  color: #4b5563;
}

.remind-current {
  font-size: 22rpx;
  color: #15803d;
  font-weight: 600;
}

.remind-chips {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8rpx;
}

.remind-stepper-wrap {
  margin-top: 14rpx;
}

.remind-chip {
  padding: 6rpx 14rpx;
  border-radius: 14rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  font-size: 22rpx;
  font-weight: 600;
  color: #4b5563;
}

.remind-chip-active {
  background-color: #dcfce7;
  border-color: #22c55e;
  color: #15803d;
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

.count-chip-custom {
  align-items: center;
  padding-top: 0;
  padding-left: 12rpx;
  padding-right: 12rpx;
}

.count-chip-custom-text {
  font-size: 26rpx;
  font-weight: 600;
}

.stepper-wrap {
  margin-top: 18rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  flex-wrap: wrap;
}

.stepper {
  display: flex;
  align-items: center;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  overflow: hidden;
}

.stepper-btn {
  width: 72rpx;
  height: 70rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  font-weight: 600;
  color: #1e1b4b;
}

.stepper-input {
  width: 96rpx;
  height: 70rpx;
  text-align: center;
  font-size: 30rpx;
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

.note-tag-chip {
  padding: 14rpx 22rpx;
  border-radius: 18rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  font-size: 25rpx;
  font-weight: 600;
  color: #374151;
}

.note-tag-chip-active {
  background-color: #eef2ff;
  border-color: #4338ca;
  color: #312e81;
}

.catalog-scroll {
  max-height: 320rpx;
}

.catalog-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
  padding: 4rpx 0;
}

.catalog-chip {
  display: flex;
  align-items: center;
  gap: 6rpx;
  padding: 12rpx 20rpx;
  border-radius: 16rpx;
  background-color: #f4f6fb;
  border: 2rpx solid #e5e7eb;
  color: #1f2937;
}

.catalog-chip-active {
  background-color: #1e1b4b;
  border-color: #1e1b4b;
  color: #ffffff;
}

.catalog-chip-added {
  opacity: 0.45;
  background-color: #f3f4f6;
}

.catalog-chip-name {
  font-size: 25rpx;
  font-weight: 600;
}

.catalog-chip-sub {
  font-size: 20rpx;
  opacity: 0.72;
}

.catalog-empty {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #6b7280;
  text-align: center;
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
