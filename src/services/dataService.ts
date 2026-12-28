import { USE_MOCK } from '@/config/app'
import { cloudService } from '@/services/cloudService'
import { mockService } from '@/services/mockService'

function hasWxCloud(): boolean {
  return typeof wx !== 'undefined' && Boolean(wx?.cloud)
}

export const isMockMode = USE_MOCK || !hasWxCloud()

export const dataService = isMockMode ? mockService : cloudService
