# Ready 了吗（squad-up）V1 需求与云开发设计文档

> 更新时间：2026-12-28  
> 状态：V1 代码骨架已完成（默认开启本地 Mock 演示模式，待接云环境联调）

---

## 1. 项目概览

- **小程序名称**：`Ready 了吗`（简称：`Ready`）
- **定位**：面向熟人好友圈的轻量约局日程工具，解决微信群里喊开黑容易被刷屏、搞不清缺几个人、临开局反复 `@` 催人等痛点。
- **合规边界**：个人主体小程序，类目建议选择 **工具 → 备忘录 / 日程管理**；仅做通过微信分享卡片/我的车队进入的熟人房间，不做陌生人公开组队大厅或交友社区。
- **后端方案**：微信云开发（CloudBase），包含云数据库 + 云函数 + 实时数据监听（`watch`）；同时抽象本地 Mock 模式，方便无云环境时快速预览调试。
- **前端方案**：**uni-app（Vue 3 + TypeScript + Vite）**。

---

## 2. V1 功能范围与页面清单

V1 共包含 **3 个核心页面** + **1 个轻量资料设置弹窗**，聚焦跑通完整闭环：**发车 → 转发群 → 三态上车/候补 → Ready 点名**。

### 2.1 首页（我的车队）
- 顶部显示当前用户昵称与头像（点击可修改，便于显示游戏圈常用称呼）。
- **进行中的局**：展示「我发起的」+「我表态过（上车/候补/待定/鸽了）」且状态为 `open` / `checking` 的房间，按开黑时间升序排列。
  - 卡片展示：游戏名、时间文案、人数进度（如 `2/3` 或 `5/5 · 候补 1`）、房间状态标签（招人中 / Ready 点名中）、我的状态角标。
- **历史局**：可折叠/切换查看最近 20 条 `finished` / `cancelled` 的房间。
- 醒目的 **「+ 发起约局」** 主按钮。
- 空态引导：无进行中的局时提示一键发起或让朋友发群卡片。

### 2.2 发车页（发起约局）
- **游戏选择**：
  - 内置预设标签：`三角洲`（默认 3 人）、`LOL`（默认 5 人）、`瓦`（默认 5 人）。
  - 个人自定义游戏标签：读取当前用户的 `customGames`，与预设并排展示。
  - **添加新游戏**：点击「+ 添加游戏」弹窗填写游戏名称（≤ 12 字）与默认人数（2~5 人），保存后持久化到个人 `users.customGames` 并自动选中；支持长按或管理入口删除自己添加的自定义游戏（不影响已创建的房间）。
- **开黑时间**：
  - 快捷选项：`马上开`、`今晚 20:00`、`今晚 21:00`、`今晚 22:00`（若当前时间已过该点，则默认提示/切为明天对应时间）。
  - 自定义日期时间选择器（支持选择日期与时分）。
- **人数上限**：快捷选择 `2 / 3 / 4 / 5` 人 + **`自定义`（2~20 人步进器/输入）**；切换游戏时自动带出该游戏的默认人数，仍可手动调整。
- **备注**（可选，≤ 40 字）：例如「大乱斗娱乐」「机密摸金缺一个」。
- 提交后自动将房主加入正式坑位（`joined`），并直接跳转到新创建的**房间详情页**，提示一键转发到微信群。

### 2.3 房间详情页（核心页面）
- **车队信息卡**：游戏名、开黑时间、人数进度（`joinedCount / maxPlayers`）、状态标签、备注、房主标识；房主可见「编辑」与「结束/解散」入口。
- **首页支持 4 位房间号进房**：顶部输入 4 位房间号可直接进入对应房间（优先匹配进行中的房间）。
- **微信群分享卡片（`onShareAppMessage`）+ 一键复制喊人邀请**：
  - 房间页同时提供「复制喊人邀请」（含游戏、时间、人数、备注与 4 位房间号，免认证即可发群）和「微信转发」（完成 30 元/年微信认证后可用）。
  - 招人中：`【三角洲】今晚 21:00 · 2/3 差1人，Ready 了吗？`
  - 已满员：`【LOL】今晚 22:00 · 5/5 已满（可候补），Ready 了吗？`
  - 点名中：`【瓦】正在 Ready 点名！2/5 已就位，速来`
  - 马上开文案显示 `马上开` 而非具体时间戳。
  - 好友点开分享卡片直接进入该房间详情页（未设置资料时可先看房间内容，点表态再引导填写昵称）。
- **三态表态区**（支持随时切换或退出）：
  - **上车（`joined` / 满员自动 `waitlist`）**：
    - 正式坑位未满：进入 `joined`，`rooms.joinedCount + 1`。
    - 正式坑位已满：自动进入候补队列 `waitlist`，按报名时间 `joinedAt` 排序。
    - 正式成员切到 `maybe` / `declined` 或退出时：自动按 `joinedAt` 升序把候补第 1 位提拔为 `joined`（补位规则详见第 4 节）。
  - **待定 / 晚点（`maybe`）**：不占正式坑位；点击可附带一句短说明（如「21:30 到」「看加班情况」，≤ 20 字）。
  - **今晚鸽了（`declined`）**：明确缺席，不占坑位。
- **成员分组展示**：
  - 正式上车（按 `joinedAt` 升序，标出房主与本轮 Ready 状态）
  - 候补队列（按 `joinedAt` 升序，显示 `候补 #1`、`候补 #2`）
  - 待定 / 晚点（附带短说明）
  - 今晚鸽了
- **临开局“点名 Ready”**：
  - **房主发起**：房间处于 `open` 且至少 1 人上车时，房主点击「发起 Ready 确认」，`readyCheckRound + 1`，房间状态变为 `checking`，房主本轮自动标记 Ready。
  - **成员响应**：已上车（`joined`）成员看到醒目的「Ready!」按钮，点击后标记本轮已就位，进度实时更新（如 `3/5 已就位`）。
  - **重新发起**：若有人掉队/时间变更，房主可再次发起新一轮点名（`readyCheckRound + 1`），无需批量清零旧记录。
- **房主管理操作**：
  - 修改开黑时间、人数上限（2~5 人）、备注；当调大 `maxPlayers` 时，若有候补成员，按顺序自动提拔填满空位。
  - 结束房间（`finished`）或解散房间（`cancelled`）。

### 2.4 昵称头像设置（轻量弹窗）
- 采用微信官方「头像昵称填写能力」（`open-type="chooseAvatar"` + `type="nickname"`），首次发车/表态前若未设置资料则弹出引导，也可随时从首页顶部修改。
- 避免直接强依赖已废弃的 `wx.getUserInfo`，降低审核与隐私合规风险。

### 2.5 V1 明确不做（留待 V2 / V3）
- 今晚玩啥投票
- 语音房号 / KOOK / YY 一键复制区
- 微信服务通知订阅提醒（满员提醒 / 开局前 10 分钟提醒）
- 鸽王统计、准时榜、趣味称号
- 公开陌生人组队大厅

---

## 3. 微信云开发（CloudBase）数据结构设计

共设计 **5 个集合**（V1 初期 3 个 + 固定开黑小队 2 个）。

### 3.1 `users`（用户资料与自定义游戏）
| 字段 | 类型 | 说明 |
|---|---|---|
| `_id` | string | 等于用户 `openid`（天然唯一，方便直接 `doc(openid)` 读取） |
| `nickName` | string | 昵称 / 游戏常用称呼 |
| `avatarUrl` | string | 头像（云存储 `fileID` 或临时默认头像标识） |
| `customGames` | array | 自定义游戏列表：`[{ id, name, defaultSize, createdAt }]` |
| `defaultGameName` | string | 个人默认游戏名称（发起约局自动预选） |
| `defaultPlayers` | number | 个人默认人数上限（`2~20`） |
| `gameSizeOverrides` | object | 按游戏名保存的个人默认人数覆盖映射（支持预设与自定义游戏） |
| `updatedAt` | date | 最后更新时间 |

- 建议权限：仅创建者/本人可读写（写操作统一走 `userProfile` 云函数）。

### 3.2 `rooms`（开黑房间）
| 字段 | 类型 | 说明 |
|---|---|---|
| `_id` | string | 云数据库自动生成 ID |
| `roomCode` | string | 4 位数字房间短码（如 `8392`），方便未认证时通过口令进房 |
| `squadId` | string | 可选绑定的固定开黑小队 ID（未绑定为空串） |
| `squadName` | string | 固定开黑小队名称快照（未绑定为空串） |
| `hostOpenid` | string | 房主 `openid` |
| `hostName` | string | 房主昵称快照（列表展示免联查） |
| `gameName` | string | 游戏名称快照（如 `三角洲` / `LOL` / `瓦` / 自定义名） |
| `startTime` | date | 计划开黑时间（`isImmediate=true` 时取创建时刻） |
| `isImmediate` | boolean | 是否为「马上开」 |
| `maxPlayers` | number | 人数上限（支持 `2 ~ 20`，快捷 `2~5` 人 + 自定义） |
| `note` | string | 房间备注（≤ 40 字） |
| `status` | string | `open`（招人中）\| `checking`（点名中）\| `finished`（已结束）\| `cancelled`（已解散） |
| `readyCheckRound` | number | Ready 点名轮次号，初始 `0`，每次发起点名 `+1` |
| `readyCheckAt` | date \| null | 最近一次发起点名时间 |
| `joinedCount` | number | 当前正式上车人数冗余计数（与 `joined` 记录在事务内同步维护） |
| `waitlistOrder` | array | 候补队列 `openid` 顺序数组（FIFO），便于 CloudBase 事务仅通过 `doc()` 原子顺位补位 |
| `createdAt` | date | 创建时间 |
| `updatedAt` | date | 最后更新时间 |

- 建议索引：`status + startTime`、`hostOpenid + status`。

### 3.3 `room_members`（房间成员与表态）
| 字段 | 类型 | 说明 |
|---|---|---|
| `_id` | string | 复合主键 `${roomId}_${openid}`，防同一用户在同一房间重复占位 |
| `roomId` | string | 所属房间 ID |
| `openid` | string | 成员 `openid` |
| `nickName` | string | 成员昵称快照 |
| `avatarUrl` | string | 成员头像快照 |
| `state` | string | `joined`（正式上车）\| `waitlist`（候补）\| `maybe`（待定/晚点）\| `declined`（今晚鸽了） |
| `maybeNote` | string | 待定/晚点短说明（≤ 20 字，仅 `maybe` 时使用） |
| `joinedAt` | date | 首次进入 `joined`/`waitlist` 或重新上车的时间（用于候补先后排序） |
| `readyRound` | number | 最近一次确认 Ready 的轮次号；`readyRound === rooms.readyCheckRound && rooms.readyCheckRound > 0` 即本轮已 Ready |
| `readyAt` | date \| null | 最近一次确认 Ready 的时间 |
| `reminderEnabled` | boolean | 是否已授权并等待发送开黑前订阅消息提醒 |
| `remindBeforeMinutes` | number | 提前提醒分钟数（默认 `10`，支持 `5/10/15/30` + 自定义 `1~120`） |
| `notifyQuota` | number | **本房间独立持有的通知额度**（防跨房间偷用其他车队的一次性订阅券） |
| `remindedAt` | date \| null | 本场提醒已发送时间 |
| `remindedStartTime` | string \| null | 已发送提醒对应的开黑时间快照（房主改期后自动重新触发） |
| `updatedAt` | date | 最后更新时间 |

- 建议索引：`roomId + state + joinedAt`、`openid + updatedAt`。

### 3.4 `squads`（固定开黑小队）
| 字段 | 类型 | 说明 |
|---|---|---|
| `_id` | string | 云数据库自动生成 ID |
| `name` | string | 小队名称（≤ 16 字） |
| `inviteCode` | string | 6 位数字入队口令（唯一） |
| `ownerOpenid` | string | 队长 `openid` |
| `ownerName` | string | 队长昵称快照 |
| `memberCount` | number | 队员人数冗余计数 |
| `createdAt` / `updatedAt` | date | 创建/更新时间 |

### 3.5 `squad_members`（小队成员关系）
| 字段 | 类型 | 说明 |
|---|---|---|
| `_id` | string | 复合主键 `${squadId}_${openid}` |
| `squadId` | string | 小队 ID |
| `openid` | string | 成员 `openid` |
| `nickName` / `avatarUrl` | string | 昵称与头像快照 |
| `role` | string | `owner` \| `member` |
| `joinedAt` | date | 入队时间 |

---

## 4. 云函数接口设计

读写分离原则：**所有写操作统一走云函数**（在云端拿可信 `openid` + 执行事务防并发超员）；**读取与实时刷新**直接用客户端云数据库查询 + `watch` 监听（`rooms` 与 `room_members` 设「所有用户可读，仅服务端/云函数可写」）。

### 4.1 `userProfile`
通过 `event.action` 分发：
- `get`：获取当前用户档案（不存在则返回空默认档案）。
- `update`：更新 `nickName`、`avatarUrl`（可选同步更新进行中房间内的本人快照）。
- `addCustomGame`：校验名称非空且不与内置/已有重名、`defaultSize` 在 `2~5` 之间，追加到 `customGames`。
- `removeCustomGame`：按 `id` 删除个人自定义游戏。
- `setDefaults`：保存个人默认游戏（`defaultGameName`）、默认人数（`defaultPlayers`）及对应游戏的默认人数覆盖（`gameSizeOverrides`）。

### 4.2 `roomAction`
通过 `event.action` 分发：
- `createRoom`：校验参数（`gameName`、`maxPlayers` 2~5、`startTime`、`isImmediate`、`note`），事务创建 `rooms` 文档（`joinedCount = 1`）并插入房主 `room_members`（`state = 'joined'`）。
- `updateState`：用户切换状态（`joined` / `maybe` / `declined` / `leave`），**必须在事务内执行**：
  - 切到 `joined`：若原本已是 `joined` 则保持；若 `joinedCount < maxPlayers` 则设为 `joined` 并 `joinedCount + 1`，否则设为 `waitlist`。
  - 从 `joined` 切走或退出：删除或更新状态，`joinedCount - 1`；立即查询该房间 `state = 'waitlist'` 中 `joinedAt` 最早的 1 条记录，自动将其提拔为 `joined`（若无候补则正常减 1）。
  - 房主不可直接 `declined` / `leave`（或给出提示需改用解散房间，V1 简化为提示「房主请点右上角/管理栏结束或解散」）。
- `startReadyCheck`：仅房主可调用，且 `status` 为 `open` / `checking`；事务内 `readyCheckRound += 1`、`status = 'checking'`、`readyCheckAt = serverDate`，同时将房主（若为 `joined`）的 `readyRound` 置为新轮次号。
- `confirmReady`：仅 `state === 'joined'` 且 `status === 'checking'` 的成员可调用，将本人 `readyRound` 置为当前 `rooms.readyCheckRound` 并记录 `readyAt`。
- `updateRoom`：仅房主可调用，修改 `startTime`、`isImmediate`、`maxPlayers`、`note`。若调大 `maxPlayers`，在事务内按 `joinedAt` 升序自动将对应数量的 `waitlist` 成员提拔为 `joined` 并更新 `joinedCount`；暂不允许把 `maxPlayers` 调小到小于当前 `joinedCount`（提示先调整人员）。
- `closeRoom`：仅房主可调用，将 `status` 更新为 `finished` 或 `cancelled`。

### 4.3 `squadAction`
通过 `event.action` 分发：
- `listMySquads`：拉取当前用户加入的所有固定小队及队员列表。
- `createSquad`：校验名称并生成唯一 6 位 `inviteCode`，创建小队及队长关系。
- `joinByCode`：先按 `inviteCode` 查出 `squadId`，再在事务内用 `doc()` 写入 `squad_members` 并递增 `memberCount`。
- `leaveSquad`：非队长退出小队并递减人数。
- `dissolveSquad`：队长解散小队并清理小队成员关系。

### 4.4 `sendReminders`（定时触发云函数）
- 模板 ID：`52qabU2-9aYG6NMVW1utC9G7PlS2xJ_-4gQkUC0Ix4o`（日程提醒 9296：`thing1` 活动名称 / `time2` 北京时间 / `thing4` 备注说明）。
- `config.json` 配置 `subscribeMessage.send` 权限与每分钟定时触发器 `0 */1 * * * * *`。
- 扫描 `open`/`checking` 且非「马上开」的车队，对 `reminderEnabled = true` 且 `notifyQuota > 0` 的已上车成员在 `startTime - remindBeforeMinutes` 到达时推送服务通知（`MP_STATE` 默认 `'trial'`），发送后扣减本房间 `notifyQuota`。
- `roomAction.startReadyCheck` 同样仅消耗本房间 `notifyQuota > 0` 的未 Ready 成员额度，发出后置 `reminderEnabled = false`，确保绝不跨房间偷用队友在其他车队的订阅券。

---

## 5. 关键设计取舍与开发期 Mock 策略

1. **为什么拆出 `room_members` 集合，不把成员数组塞进 `rooms`？**
   - 多人同时点「上车」或「Ready」时，独立文档 `_id = ${roomId}_${openid}` 配合事务可以彻底避免数组覆盖丢失更新。
   - 首页「我的车队」直接按 `room_members.openid` 就能精准反查「我参与过的所有房间」，无需全表扫描数组。
2. **为什么用 `readyCheckRound` 轮次号而不是 `isReady: boolean`？**
   - 房主重新发起点名时，只需将 `rooms.readyCheckRound + 1`（1 次文档写入），不用批量更新所有成员的 `isReady = false`；客户端直接比较 `member.readyRound === room.readyCheckRound` 即可判定本轮是否就位，天然原子且无竞态。
3. **开发期 Mock / 演示模式抽象**：
   - 在代码层抽象统一的 `services/dataService` 接口，提供两套实现：
     - `cloudService`：对接真实微信云开发（`wx.cloud.database()` + `wx.cloud.callFunction()` + `watch`）。
     - `mockService`：基于本地存储 + 预设假好友数据（三角洲 2/3、LOL 5/5 候补、瓦点名中等场景），即使尚未开通云环境，也能在微信开发者工具里完整走通所有页面与交互。
   - 通过单一配置开关（如 `USE_MOCK`）切换，上线前切回 `false` 即可。
