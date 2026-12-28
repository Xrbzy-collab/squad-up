<script setup lang="ts">
import { onLaunch, onShow } from '@dcloudio/uni-app'
import { dataService } from '@/services/dataService'
import { markAppForeground } from '@/utils/clipboard'

onLaunch(() => {
  dataService.init()
})

onShow(() => {
  markAppForeground()
})
</script>

<style>
page {
  background-color: #f4f6fb;
  color: #111827;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', 'Microsoft YaHei',
    sans-serif;
  font-size: 28rpx;
  line-height: 1.5;
  box-sizing: border-box;
}

view,
text,
input,
textarea,
button,
scroll-view {
  box-sizing: border-box;
}

button {
  margin: 0;
  padding: 0;
  background: transparent;
  line-height: inherit;
  font-size: inherit;
  color: inherit;
}

button::after {
  border: none;
}

.card {
  background-color: #ffffff;
  border-radius: 24rpx;
  padding: 28rpx;
  box-shadow: 0 8rpx 28rpx rgba(30, 27, 75, 0.06);
}

.btn-primary {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 88rpx;
  border-radius: 44rpx;
  background: linear-gradient(135deg, #312e81 0%, #1e1b4b 100%);
  color: #ffffff;
  font-size: 30rpx;
  font-weight: 600;
  box-shadow: 0 10rpx 24rpx rgba(30, 27, 75, 0.24);
}

.btn-primary-active {
  opacity: 0.9;
}

.btn-ready {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 88rpx;
  border-radius: 44rpx;
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: #ffffff;
  font-size: 30rpx;
  font-weight: 700;
  box-shadow: 0 10rpx 24rpx rgba(34, 197, 94, 0.3);
}

.btn-secondary {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 80rpx;
  border-radius: 40rpx;
  background-color: #eef2ff;
  color: #312e81;
  font-size: 28rpx;
  font-weight: 600;
}

.btn-ghost {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 76rpx;
  border-radius: 38rpx;
  background-color: #f3f4f6;
  color: #4b5563;
  font-size: 26rpx;
  font-weight: 500;
}

.btn-danger-ghost {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 76rpx;
  border-radius: 38rpx;
  background-color: #fef2f2;
  color: #dc2626;
  font-size: 26rpx;
  font-weight: 500;
}

.safe-bottom {
  padding-bottom: calc(28rpx + env(safe-area-inset-bottom));
}

.text-muted {
  color: #6b7280;
}

.text-subtle {
  color: #9ca3af;
}
</style>
