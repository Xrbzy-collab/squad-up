<template>
  <view v-if="visible" class="modal-mask" @tap="onCancel">
    <view class="modal-panel" @tap.stop>
      <view class="modal-title">设置开黑名片</view>
      <view class="modal-subtitle">朋友在车队里会看到这个称呼</view>

      <view class="avatar-row">
        <button class="avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
          <image v-if="draftAvatar" class="avatar-img" :src="draftAvatar" mode="aspectFill" />
          <view v-else class="avatar-placeholder">{{ avatarInitial }}</view>
          <view class="avatar-tip">点击更换头像</view>
        </button>
      </view>

      <view class="field">
        <view class="field-label">昵称 / 游戏 ID</view>
        <input
          v-model="draftName"
          class="field-input"
          type="nickname"
          :maxlength="maxLength"
          :adjust-position="false"
          placeholder="例如：阿泽 / 摸金鼠王"
          placeholder-class="input-placeholder"
          @blur="onNicknameBlur"
        />
      </view>

      <view class="modal-actions">
        <button class="btn-ghost action-half" @tap="onCancel">取消</button>
        <button class="btn-primary action-half" :disabled="saving" @tap="onConfirm">
          {{ saving ? '保存中...' : '保存' }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { MAX_NICKNAME_LENGTH } from '@/config/app'
import { dataService } from '@/services/dataService'
import type { UserProfile } from '@/types/squad'

const props = defineProps<{
  visible: boolean
  initialName: string
  initialAvatar: string
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'saved', profile: UserProfile): void
}>()

const maxLength = MAX_NICKNAME_LENGTH
const draftName = ref('')
const draftAvatar = ref('')
const saving = ref(false)

const avatarInitial = computed(() => {
  const name = draftName.value.trim()
  return name ? name.slice(0, 1).toUpperCase() : 'R'
})

watch(
  () => props.visible,
  (show) => {
    if (show) {
      draftName.value = props.initialName || ''
      draftAvatar.value = props.initialAvatar || ''
    }
  },
  { immediate: true },
)

function onChooseAvatar(event: unknown) {
  const detail = (event as { detail?: { avatarUrl?: string } })?.detail
  if (detail?.avatarUrl) {
    draftAvatar.value = detail.avatarUrl
  }
}

function onNicknameBlur(event: unknown) {
  const detail = (event as { detail?: { value?: string } })?.detail
  if (typeof detail?.value === 'string' && detail.value.trim()) {
    draftName.value = detail.value.trim().slice(0, maxLength)
  }
}

function onCancel() {
  if (saving.value) return
  emit('update:visible', false)
}

async function onConfirm() {
  if (saving.value) return
  const nickName = draftName.value.trim()
  if (!nickName) {
    uni.showToast({ title: '请先输入昵称', icon: 'none' })
    return
  }
  saving.value = true
  try {
    const profile = await dataService.updateProfile({
      nickName,
      avatarUrl: draftAvatar.value,
    })
    uni.showToast({ title: '已保存', icon: 'success' })
    emit('saved', profile)
    emit('update:visible', false)
  } catch (err) {
    uni.showToast({
      title: err instanceof Error ? err.message : '保存失败',
      icon: 'none',
    })
  } finally {
    saving.value = false
  }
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
  box-shadow: 0 20rpx 60rpx rgba(15, 23, 42, 0.25);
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

.avatar-row {
  margin-top: 28rpx;
  display: flex;
  justify-content: center;
}

.avatar-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.avatar-img {
  width: 128rpx;
  height: 128rpx;
  border-radius: 64rpx;
  background-color: #eef2ff;
  border: 4rpx solid #e0e7ff;
}

.avatar-placeholder {
  width: 128rpx;
  height: 128rpx;
  border-radius: 64rpx;
  background: linear-gradient(135deg, #312e81 0%, #4338ca 100%);
  color: #ffffff;
  font-size: 48rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-tip {
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #4338ca;
}

.field {
  margin-top: 28rpx;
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

.modal-actions {
  margin-top: 32rpx;
  display: flex;
  gap: 20rpx;
}

.action-half {
  flex: 1;
}
</style>
