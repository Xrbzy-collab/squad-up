# 开发日志

记录 `Ready 了吗（squad-up）` 从立项到上线的开发过程、关键决策与踩坑笔记。

---

## 2026-12-28：立项初始化、V1 设计定稿与代码骨架落地

### 目标
完成 GitHub 私有仓库与本地工作区初始化，确定技术栈、V1 功能范围与微信云开发数据结构，并搭出可运行的 V1 小程序代码与云函数骨架。

### 完成事项
- 创建 GitHub 私有仓库 `Xrbzy-collab/squad-up`，初始化本地 `main` 分支并关联 `origin`
- 确定小程序名称 `Ready 了吗`（简称 `Ready`），导出头像 `assets/avatar-144.png` 与 `assets/avatar-512.png`
- 确定技术栈：**uni-app（Vue 3 + TypeScript + Vite）+ 微信云开发（CloudBase）**
- 完成 V1 设计文档：[docs/v1-spec.md](docs/v1-spec.md)
- 搭建项目脚手架与完整 V1 代码：
  - `vite.config.ts` 内置 `copyCloudFunctionsPlugin`，编译 `mp-weixin` 时自动拷贝 `cloudfunctions/` 并补写 `project.config.json` 的 `cloudfunctionRoot`
  - 实现双模式数据层：`src/services/mockService.ts`（默认演示模式，含预设车队与完整候补/点名逻辑）+ `src/services/cloudService.ts`（真实云开发 + `watch` 实时监听）
  - 完成 3 个核心页面：`pages/index/index`（我的车队）、`pages/create/index`（发起约局 + 自定义新游戏）、`pages/room/index`（分享卡片 + 三态表态/自动候补 + Ready 点名 + 房主管理）与 `components/ProfileModal.vue`
  - 编写 CloudBase 云函数：`cloudfunctions/userProfile` 与 `cloudfunctions/roomAction`

### 决策与踩坑
- 仓库设为 `Private`，方便前期记录想法、试错与个人开发过程
- `.gitignore` 已预设微信小程序与 Node/pnpm 常见忽略项（含 `project.private.config.json`、`miniprogram_npm/` 等）
- 数据模型拆分 `rooms` 与 `room_members`（复合主键 `${roomId}_${openid}`）以防并发覆盖，并用 `readyCheckRound` 轮次号替代批量重置布尔值
- CloudBase 事务 `db.runTransaction` 不支持 `.where().get()`，因此在 `rooms` 上增加 `waitlistOrder: string[]` FIFO 队列，确保候补自动顺位补位全部只走 `doc()` 操作
- Windows PowerShell 执行策略拦截 `pnpm.ps1`，本地命令统一使用 `pnpm.cmd`

### 下一步
- 用微信开发者工具打开 `dist/build/mp-weixin` 验收演示模式界面与交互
- 填写小程序 `AppID`、开通云开发环境、建集合并部署两个云函数
- 切换 `USE_MOCK = false` 进行真机与好友群分享卡片联调

---

## 日志模板

```markdown
## YYYY-MM-DD：阶段标题

### 目标
-

### 完成事项
-

### 决策与踩坑
-

### 下一步
-
```
