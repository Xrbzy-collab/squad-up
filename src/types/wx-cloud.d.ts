/* eslint-disable @typescript-eslint/no-explicit-any */
interface WxCloudWatcher {
  close: () => void | Promise<void>
}

interface WxCloudDocRef {
  get: () => Promise<{ data: any }>
  watch: (options: {
    onChange: (snapshot: { docs: any[] }) => void
    onError: (err: any) => void
  }) => WxCloudWatcher
}

interface WxCloudQuery {
  where: (condition: Record<string, any>) => WxCloudQuery
  orderBy: (fieldPath: string, order: 'asc' | 'desc') => WxCloudQuery
  limit: (value: number) => WxCloudQuery
  get: () => Promise<{ data: any[] }>
  watch: (options: {
    onChange: (snapshot: { docs: any[] }) => void
    onError: (err: any) => void
  }) => WxCloudWatcher
}

interface WxCloudCollection extends WxCloudQuery {
  doc: (docId: string) => WxCloudDocRef
}

interface WxCloudDatabase {
  collection: (name: string) => WxCloudCollection
  command: {
    in: (values: any[]) => any
    neq: (value: any) => any
    gt: (value: any) => any
    lt: (value: any) => any
  }
}

interface WxCloudNamespace {
  init: (options?: { env?: string; traceUser?: boolean }) => void
  database: () => WxCloudDatabase
  callFunction: (options: {
    name: string
    data?: Record<string, any>
  }) => Promise<{ result: any }>
  uploadFile: (options: {
    cloudPath: string
    filePath: string
  }) => Promise<{ fileID: string }>
}

declare const wx:
  | {
      cloud?: WxCloudNamespace
    }
  | undefined
