<template>
  <view v-if="visible" class="modal-mask" @tap="onClose">
    <view class="modal-panel" @tap.stop>
      <view class="modal-head">
        <view class="modal-title">固定开黑小队</view>
        <view class="modal-close" @tap="onClose">×</view>
      </view>
      <view class="modal-subtitle">加入一次后，队里任何人发车都会直接出现在首页</view>

      <view class="seg-tabs">
        <view
          class="seg-tab"
          :class="{ 'seg-tab-active': activeTab === 'list' }"
          @tap="switchTab('list')"
        >
          我的小队 ({{ squads.length }})
        </view>
        <view
          class="seg-tab"
          :class="{ 'seg-tab-active': activeTab === 'join' }"
          @tap="switchTab('join')"
        >
          输口令加入
        </view>
        <view
          class="seg-tab"
          :class="{ 'seg-tab-active': activeTab === 'create' }"
          @tap="switchTab('create')"
        >
          创建小队
        </view>
      </view>

      <!-- 我的小队列表 -->
      <scroll-view v-if="activeTab === 'list'" class="tab-body" scroll-y>
        <view v-if="squads.length === 0" class="empty-box">
          <view class="empty-text">还没有加入任何小队</view>
          <view class="empty-btns">
            <button class="btn-secondary empty-btn" @tap="activeTab = 'join'">输口令加入</button>
            <button class="btn-primary empty-btn" @tap="activeTab = 'create'">创建小队</button>
          </view>
        </view>

        <view v-for="sq in squads" :key="sq._id" class="squad-item">
          <view class="squad-item-top">
            <view class="squad-name-row">
              <text class="squad-name">{{ sq.name }}</text>
              <text class="squad-role">{{ sq.myRole === 'owner' ? '队长' : '队员' }}</text>
            </view>
            <text class="squad-count">{{ sq.memberCount }} 人</text>
          </view>

          <view class="squad-code-row">
            <view class="squad-code-text" @tap="onCopyCode(sq.inviteCode)">
              入队口令：<text class="code-num">{{ sq.inviteCode }}</text>
            </view>
            <view class="copy-pill" @tap="onCopyInvite(sq)">复制入队邀请</view>
          </view>

          <view v-if="sq.members && sq.members.length > 0" class="member-chips">
            <view v-for="m in sq.members" :key="m._id" class="member-chip">
              {{ m.nickName }}{{ m.role === 'owner' ? '·队' : '' }}
            </view>
          </view>

          <view class="squad-foot">
            <text
              class="danger-link"
              @tap="sq.myRole === 'owner' ? onDissolve(sq) : onLeave(sq)"
            >
              {{ sq.myRole === 'owner' ? '解散小队' : '退出小队' }}
            </text>
          </view>
        </view>
      </scroll-view>

      <!-- 输口令加入 -->
      <view v-else-if="activeTab === 'join'" class="tab-body form-body">
        <view class="field">
          <view class="field-label">6 位数字小队口令</view>
          <input
            v-model="joinCode"
            class="field-input"
            type="number"
            :maxlength="6"
            :adjust-position="false"
            placeholder="例如：668899"
            placeholder-class="input-placeholder"
            @confirm="onJoin"
          />
        </view>
        <view class="form-tip">向小队队长或群友索要 6 位入队口令，加入一次后长期有效。</view>
        <button class="btn-primary submit-btn" :disabled="submitting" @tap="onJoin">
          {{ submitting ? '加入中...' : '立即加入小队' }}
        </button>
      </view>

      <!-- 创建小队（预设主题 + 后缀，避免自由输入） -->
      <view v-else class="tab-body form-body">
        <view class="field">
          <view class="field-label">选择小队主题</view>
          <view class="preset-grid">
            <view
              v-for="item in squadNamePresets"
              :key="item"
              class="preset-chip"
              :class="{ 'preset-chip-active': selectedSquadPreset === item }"
              @tap="selectedSquadPreset = item"
            >
              {{ item }}
            </view>
          </view>
        </view>
        <view class="field suffix-field">
          <view class="field-label">编号后缀（可选）</view>
          <view class="preset-grid">
            <view
              v-for="suf in squadSuffixPresets"
              :key="suf || 'none'"
              class="preset-chip"
              :class="{ 'preset-chip-active': selectedSquadSuffix === suf }"
              @tap="selectedSquadSuffix = suf"
            >
              {{ suf || '无后缀' }}
            </view>
          </view>
        </view>
        <view class="squad-preview">将创建小队：「{{ composedSquadName }}」</view>
        <view class="form-tip">创建后会自动生成 6 位入队口令，复制发群里邀请朋友加入即可。</view>
        <button class="btn-primary submit-btn" :disabled="submitting" @tap="onCreate">
          {{ submitting ? '创建中...' : '创建并生成口令' }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { SQUAD_NAME_PRESETS, SQUAD_SUFFIX_PRESETS } from '@/config/app'
import { dataService } from '@/services/dataService'
import type { Squad } from '@/types/squad'
import { buildSquadInviteText } from '@/utils/time'
import { markClipboardHandled } from '@/utils/clipboard'

const props = defineProps<{
  visible: boolean
  squads: Squad[]
  initialTab?: 'list' | 'join' | 'create'
  userNickName?: string
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'changed', selectedSquadId?: string): void
  (e: 'require-profile'): void
}>()

const squadNamePresets = SQUAD_NAME_PRESETS
const squadSuffixPresets = SQUAD_SUFFIX_PRESETS
const activeTab = ref<'list' | 'join' | 'create'>('list')
const joinCode = ref('')
const selectedSquadPreset = ref<string>(SQUAD_NAME_PRESETS[0])
const selectedSquadSuffix = ref<string>('')
const submitting = ref(false)

const composedSquadName = computed(() => `${selectedSquadPreset.value}${selectedSquadSuffix.value}`)

watch(
  () => props.visible,
  (show) => {
    if (show) {
      activeTab.value = props.initialTab || (props.squads.length > 0 ? 'list' : 'create')
      joinCode.value = ''
      selectedSquadPreset.value = SQUAD_NAME_PRESETS[0]
      selectedSquadSuffix.value = ''
    }
  },
)

function switchTab(tab: 'list' | 'join' | 'create') {
  activeTab.value = tab
}

function onClose() {
  if (submitting.value) return
  emit('update:visible', false)
}

function ensureProfile(): boolean {
  if (props.userNickName && props.userNickName.trim()) {
    return true
  }
  emit('update:visible', false)
  emit('require-profile')
  return false
}

function onCopyCode(code: string) {
  markClipboardHandled('squad', code)
  uni.setClipboardData({
    data: code,
    success: () => uni.showToast({ title: `已复制口令 ${code}`, icon: 'success' }),
  })
}

function onCopyInvite(squad: Squad) {
  markClipboardHandled('squad', squad.inviteCode)
  uni.setClipboardData({
    data: buildSquadInviteText(squad),
    success: () => uni.showToast({ title: '已复制，去群里粘贴吧', icon: 'success' }),
  })
}

async function onJoin() {
  if (submitting.value) return
  if (!ensureProfile()) return
  const code = joinCode.value.trim()
  if (!/^\d{6}$/.test(code)) {
    uni.showToast({ title: '请输入 6 位数字小队口令', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    const res = await dataService.joinSquadByCode(code)
    uni.showToast({
      title: res.alreadyMember ? `你已在「${res.squad.name}」中` : `已加入「${res.squad.name}」`,
      icon: 'success',
    })
    emit('changed', res.squad._id)
    emit('update:visible', false)
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '加入失败',
      icon: 'none',
    })
  } finally {
    submitting.value = false
  }
}

async function onCreate() {
  if (submitting.value) return
  if (!ensureProfile()) return
  const name = composedSquadName.value.trim()
  if (!name) {
    uni.showToast({ title: '请选择小队名称', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    const squad = await dataService.createSquad(name)
    uni.showToast({ title: `已创建，口令 ${squad.inviteCode}`, icon: 'none' })
    activeTab.value = 'list'
    selectedSquadPreset.value = SQUAD_NAME_PRESETS[0]
    selectedSquadSuffix.value = ''
    emit('changed', squad._id)
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '创建失败',
      icon: 'none',
    })
  } finally {
    submitting.value = false
  }
}

function onLeave(squad: Squad) {
  uni.showModal({
    title: '退出小队',
    content: `确定退出「${squad.name}」吗？退出后首页将不再自动展示该小队新车队。`,
    confirmText: '退出',
    confirmColor: '#dc2626',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await dataService.leaveSquad(squad._id)
        uni.showToast({ title: '已退出小队', icon: 'success' })
        emit('changed', '')
      } catch (err) {
        uni.showToast({
          title: err instanceof Error ? err.message : '退出失败',
          icon: 'none',
        })
      }
    },
  })
}

function onDissolve(squad: Squad) {
  uni.showModal({
    title: '解散小队',
    content: `确定解散「${squad.name}」吗？（不会删除历史开黑记录）`,
    confirmText: '解散',
    confirmColor: '#dc2626',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await dataService.dissolveSquad(squad._id)
        uni.showToast({ title: '已解散小队', icon: 'success' })
        emit('changed', '')
      } catch (err) {
        uni.showToast({
          title: err instanceof Error ? err.message : '解散失败',
          icon: 'none',
        })
      }
    },
  })
}
</script>

<style scoped>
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
  padding: 96rpx 36rpx 40rpx;
  z-index: 999;
}

.modal-panel {
  width: 100%;
  max-height: calc(100vh - 160rpx);
  overflow-y: auto;
  background-color: #ffffff;
  border-radius: 28rpx;
  padding: 32rpx 28rpx;
  box-shadow: 0 20rpx 60rpx rgba(15, 23, 42, 0.25);
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.modal-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #1e1b4b;
}

.modal-close {
  width: 56rpx;
  height: 56rpx;
  line-height: 52rpx;
  text-align: center;
  font-size: 40rpx;
  color: #9ca3af;
}

.modal-subtitle {
  margin-top: 6rpx;
  font-size: 23rpx;
  color: #6b7280;
}

.seg-tabs {
  margin-top: 22rpx;
  display: flex;
  background-color: #f4f6fb;
  border-radius: 16rpx;
  padding: 6rpx;
}

.seg-tab {
  flex: 1;
  height: 62rpx;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  color: #4b5563;
  font-weight: 500;
}

.seg-tab-active {
  background-color: #ffffff;
  color: #1e1b4b;
  font-weight: 700;
  box-shadow: 0 4rpx 12rpx rgba(30, 27, 75, 0.08);
}

.tab-body {
  margin-top: 22rpx;
  max-height: 640rpx;
}

.empty-box {
  padding: 40rpx 16rpx 24rpx;
  text-align: center;
}

.empty-text {
  font-size: 26rpx;
  color: #6b7280;
}

.empty-btns {
  margin-top: 24rpx;
  display: flex;
  gap: 16rpx;
}

.empty-btn {
  flex: 1;
}

.squad-item {
  background-color: #f8faff;
  border: 2rpx solid #e0e7ff;
  border-radius: 20rpx;
  padding: 22rpx;
  margin-bottom: 16rpx;
}

.squad-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.squad-name-row {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.squad-name {
  font-size: 30rpx;
  font-weight: 700;
  color: #1e1b4b;
}

.squad-role {
  padding: 2rpx 10rpx;
  border-radius: 8rpx;
  background-color: #fef3c7;
  color: #b45309;
  font-size: 20rpx;
  font-weight: 600;
}

.squad-count {
  font-size: 24rpx;
  color: #4338ca;
  font-weight: 600;
}

.squad-code-row {
  margin-top: 14rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.squad-code-text {
  font-size: 24rpx;
  color: #4b5563;
}

.code-num {
  font-weight: 700;
  color: #1e1b4b;
  letter-spacing: 2rpx;
}

.copy-pill {
  padding: 8rpx 18rpx;
  border-radius: 20rpx;
  background-color: #1e1b4b;
  color: #ffffff;
  font-size: 22rpx;
  font-weight: 600;
}

.member-chips {
  margin-top: 14rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.member-chip {
  padding: 4rpx 14rpx;
  border-radius: 14rpx;
  background-color: #ffffff;
  border: 1rpx solid #e5e7eb;
  font-size: 22rpx;
  color: #374151;
}

.squad-foot {
  margin-top: 14rpx;
  text-align: right;
}

.danger-link {
  font-size: 22rpx;
  color: #dc2626;
}

.form-body {
  padding-bottom: 8rpx;
}

.field {
  margin-top: 8rpx;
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

.suffix-field {
  margin-top: 20rpx;
}

.preset-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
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
  background-color: #1e1b4b;
  border-color: #1e1b4b;
  color: #ffffff;
}

.squad-preview {
  margin-top: 18rpx;
  padding: 14rpx 20rpx;
  border-radius: 14rpx;
  background-color: #eef2ff;
  color: #312e81;
  font-size: 25rpx;
  font-weight: 600;
  text-align: center;
}

.input-placeholder {
  color: #9ca3af;
}

.form-tip {
  margin-top: 14rpx;
  font-size: 22rpx;
  color: #6b7280;
}

.submit-btn {
  margin-top: 28rpx;
}
</style>
