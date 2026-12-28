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

- 确定后端走微信云开发免费体验版先行验证：填入 `AppID: wx47c387c3b12e3346` 与 `CLOUD_ENV_ID: squad-up-d7gogfu09d1d7c5b6`，`USE_MOCK = false`
- 修复云开发 Node 16 环境 `145 code exit unexpected` 崩溃：升级 `wx-server-sdk` 至 `latest` 并通过 `dependencies`/`overrides` 锁定 `sax: 1.8.1`
- 新增 **4 位数字房间号（`roomCode`）+ 首页输号进房 + 房间页一键复制喊人邀请**，兼容未完成微信认证时的真机邀请测试（同时保留「微信转发」按钮）
- 实现 **方案 A：固定开黑小队（`squads` / `squad_members` + `squadAction` 云函数 + `SquadModal.vue`）**：
  - 首页支持创建小队、输 6 位口令加入、按小队筛选车队；「全部」视图自动拉取所在小队的全部进行中车队
  - 发车页支持选择绑定小队（默认沿用首页选中）；房间页与车队卡片展示所属小队标签
  - 禁用 `manifest.json` 中微信开发者工具二次编译（`es6`/`postcss`/`minified`: `false`），避免热重载缓存错位
- 修复云存储未开通导致的头像保存报错（`Storage bucket not exist`）：`uploadAvatarIfNeeded` 在 `uploadFile` 失败时自动压缩图片并回退为 Base64 Data URI 写入用户资料，`userProfile` 云函数同步增加体积保护
- 优化首页切换小队速度与过渡手感：`cloudService` 缓存当前用户免除重复云函数调用，「全部」视图同时拉取小队近期全部车队；首页改为 0ms 本地筛选 + `loadSeq` 防竞态静默刷新 + 平滑过渡动画（`.squad-pill` / `.tab-item` 缓动与列表 `fadeSlideIn`）
- 新增剪贴板口令自动识别（`src/utils/clipboard.ts`）：仅在从微信切回小程序前台（`App.onShow`）时读取一次（内部页面返回不重复触发）；识别成功后在首页顶部展示**无遮罩轻提示条**并支持一键入队/进房，已处理与自己复制的口令自动去重
- 扩充人数上限支持自定义（`2~20` 人）：发车页「几人车」、添加新游戏弹窗、房主「修改车队信息」弹窗均新增「自定义」+ 步进器，`roomAction` / `userProfile` 云函数同步放宽 `MAX_PLAYERS = 20`
- 新增个人发车默认值配置：发车页支持「设为我的默认」（保存默认「玩什么」+「几人车」及按游戏记住人数覆盖 `gameSizeOverrides`），本地缓存 0ms 预填 + 云端 `userProfile.setDefaults` 跨设备持久化
- 接入开黑前微信一次性订阅消息提醒（模板 `52qabU2-9aYG6NMVW1utC9G7PlS2xJ_-4gQkUC0Ix4o`）：默认提前 `10` 分钟（可选 `5/10/15/30` 分或关闭）；新增定时云函数 `sendReminders`（每分钟触发器 + `subscribeMessage.send` + UTC+8 时间格式化 + 改期自动重提醒）
- 体验优化：剪贴板口令轻提示条改为悬浮在底部按钮上方（不挤压列表）；全部输入弹窗改为打开即固定靠上安全区（`align-items: flex-start; padding-top: 96rpx` + `:adjust-position="false"`），彻底解决聚焦后动态位移导致微信原生 `<input>` 文字/光标错位的 Bug；加大发车页底部留白防「一句话备注」被遮挡；微信提醒支持自定义提前 `1~120` 分钟（`sendReminders` 扫描窗口同步扩至 `125` 分钟）
- Ready 点名接入微信订阅消息 + 每房间独立 `notifyQuota` 记账：新建 `cloudfunctions/roomAction/config.json`（开通 `subscribeMessage.send`）；「马上开」上车也领 1 份本场额度专供点名催人，定时提醒与点名共享本房间额度且发 1 条扣 1，绝不跨房间偷用队友在其他车队的券
- **0.1.1 过审改版（去自由文本 UGC）**：个人主体 `0.1.0` 首次提审因「用户自行生成内容 / 社交-笔记」被拒（审核截图定位在 `发起约局` 页），已将 5 处对外可见自由文本输入全部改为预设选择（无需改动或重部署云函数）：
  - `src/config/app.ts`：新增 18 项常用游戏/活动目录 `EXTRA_GAME_CATALOG`、车队标签 `ROOM_NOTE_PRESETS`、待定说明 `MAYBE_NOTE_PRESETS`、小队名称与后缀 `SQUAD_NAME_PRESETS` / `SQUAD_SUFFIX_PRESETS`
  - `pages/create/index.vue`：「一句话备注」`<textarea>` → 最多选 2 个车队标签；「添加新游戏」自由输入框 → 18 项预设目录勾选
  - `pages/room/index.vue`：「待定说明」与「修改车队备注」自由输入框 → 预设标签选择
  - `components/SquadModal.vue`：「创建小队」自由输入框 → 预设主题 + 后缀组合生成
  - `components/ProfileModal.vue`：保留官方 `chooseAvatar` 与 `type="nickname"`，文案柔和调整为身份识别表述
  - 校验通过：`vue-tsc --noEmit` 0 错误、`build:mp-weixin` 成功，全项目 0 `<textarea>`、0 自由文本 `<input>`（仅保留数字输入与微信官方 `type="nickname"`），构建产物无 `??` 语法
- 确定抖音快节奏宣传片 + Google Flow（`Omni 1.2 Flash`）混剪方案，已落盘至 [docs/video-plan.md](docs/video-plan.md) 供跨设备续做

### 决策与踩坑
- 仓库设为 `Private`，方便前期记录想法、试错与个人开发过程
- `.gitignore` 已预设微信小程序与 Node/pnpm 常见忽略项（含 `project.private.config.json`、`miniprogram_npm/` 等）
- 数据模型拆分 `rooms` 与 `room_members`（复合主键 `${roomId}_${openid}`）以防并发覆盖，并用 `readyCheckRound` 轮次号替代批量重置布尔值
- CloudBase 事务 `db.runTransaction` 不支持 `.where().get()`，因此在 `rooms` 上增加 `waitlistOrder: string[]` FIFO 队列，确保候补自动顺位补位全部只走 `doc()` 操作
- 微信云开发默认 Node 16 环境下，`wx-server-sdk@2.6.3` 间接拉取 `sax@2.0.1`（要求 Node ≥ 22）会在 `runtime.js` 启动阶段直接崩溃，锁定 `sax@1.8.1` 即可解决
- 个人主体微信小程序对任何对外可见的自由文本输入（UGC）审查极严，服务类目建议将 `工具 > 预约/报名` 设为主营并删除 `工具 > 备忘录`；审核员使用全新 OpenID，看不到开发者个人历史测试数据
- 新注册未认证小程序无法使用 `open-type="share"` 转发卡片（需个人微信认证 30 元/年），先通过 4 位房间号 + 复制邀请文案跑通真机好友测试
- Windows PowerShell 执行策略拦截 `pnpm.ps1`，本地命令统一使用 `pnpm.cmd`

### 下一步
- 新建云数据库集合 `squads`、`squad_members`，并部署 `squadAction` / `roomAction` / `userProfile` 三个云函数
- 清缓存重新编译并上传体验版，与朋友真机测完固定小队自动可见、房间号进房、候补顺位与 Ready 点名
- 按需决定是否开通个人微信认证（30 元/年）以解锁群转发卡片
- 后续若朋友高频使用且云开发到期，再将后端迁移至自建服务器（Java + SQLite/MySQL）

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
