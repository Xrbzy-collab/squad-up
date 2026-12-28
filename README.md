# Ready 了吗（squad-up）

一个用于朋友之间约着打游戏的微信小程序，方便快速发起开黑局、统计人数与时间、减少群聊刷屏和反复确认。

## 技术栈

- **前端**：uni-app（Vue 3 + TypeScript + Vite）
- **后端**：微信云开发（CloudBase：`cloudfunctions/` + 云数据库 + 实时监听 `watch`）
- **演示模式**：内置本地 Mock 数据层（`src/config/app.ts` 中 `USE_MOCK` 控制，已接入 `squad-up-d7gogfu09d1d7c5b6`）

## V1 功能范围

- **常用游戏 + 自定义添加**：内置 `三角洲`（3人）、`LOL`（5人）、`瓦`（5人），支持添加与删除个人新游戏
- **发起开黑局**：快捷时间 / 自定义时间、快捷 `2~5` 人 + 自定义人数（最高 `20` 人）、备注
- **固定开黑小队（方案 A）**：建队/输 6 位口令加入一次，队里任何人发车都会直接出现在首页，支持多小队筛选
- **4 位房间号 + 一键复制喊人邀请**：首页输 4 位房间号进房，房间页支持复制群邀请文案（未认证也可测）与微信群转发卡片
- **三态表态 + 自动候补**：上车（满员自动候补、退坑自动顺位补位）/ 待定晚点 / 今晚鸽了
- **临开局点名 Ready**：房主发起确认，已上车好友一键 `Ready!`
- **开黑前微信订阅提醒**：默认提前 `10` 分钟推送微信服务通知（支持 `5/10/15/30` 分钟或关闭），点通知直达房间页
- **房主管理**：重新发起点名、修改时间/人数/备注（扩编自动提拔候补）、结束/解散车队

## 目录结构

```text
squad-up/
├── assets/                   # 原始导出头像（avatar-144.png / avatar-512.png）
├── cloudfunctions/
│   ├── userProfile/          # 用户资料与自定义游戏云函数
│   ├── roomAction/           # 房间事务、候补补位、房间号与 Ready 点名云函数
│   ├── squadAction/          # 固定开黑小队创建/口令加入/退出/解散云函数
│   └── sendReminders/        # 开黑前定时微信订阅消息提醒云函数（含 timer 触发器）
├── docs/
│   ├── dev-log.md            # 开发记录与踩坑日志
│   └── v1-spec.md            # V1 需求与云开发数据结构设计
├── src/
│   ├── components/           # 公共组件（ProfileModal）
│   ├── config/               # 应用配置（USE_MOCK / CLOUD_ENV_ID / 预设游戏）
│   ├── pages/                # 首页 / 发车页 / 房间详情页
│   ├── services/             # dataService 抽象层（mockService + cloudService）
│   ├── static/               # 小程序静态资源（logo.png）
│   ├── types/                # TypeScript 类型定义
│   └── utils/                # 时间格式化与分享标题工具
├── package.json
├── tsconfig.json
└── vite.config.ts            # 构建 mp-weixin 时自动拷贝 cloudfunctions 并配置 cloudfunctionRoot
```

## 本地运行与预览

```powershell
# 1. 安装依赖（PowerShell 若禁用脚本，请用 pnpm.cmd）
pnpm.cmd install

# 2. 类型检查
pnpm.cmd run type-check

# 3. 编译微信小程序（开发热更新 / 生产构建）
pnpm.cmd run dev:mp-weixin
# 或
pnpm.cmd run build:mp-weixin

# 4. 可选：H5 浏览器快速预览
pnpm.cmd run dev:h5
```

使用**微信开发者工具**导入编译输出目录：
- 开发模式：`d:\squad-up\dist\dev\mp-weixin`
- 生产构建：`d:\squad-up\dist\build\mp-weixin`

## 切换到真实微信云开发

1. 在 `src/manifest.json` 填入你的小程序 `appid`（`mp-weixin.appid`）。
2. 在微信开发者工具中开通**云开发**并创建一个环境，复制环境 ID。
3. 创建 5 个云数据库集合：`users`、`rooms`、`room_members`、`squads`、`squad_members`。
   - `users`：仅创建者/本人读写（写操作走云函数）。
   - `rooms`、`room_members`、`squads`、`squad_members`：所有用户可读，仅创建者/云函数可写。
4. 在微信开发者工具左侧 `cloudfunctions/` 下分别右键 `userProfile`、`roomAction`、`squadAction`、`sendReminders`，选择 **上传并部署：云端安装依赖**；再额外右键 `sendReminders` 点击 **上传触发器**。
5. 将 `src/config/app.ts` 中的 `USE_MOCK` 改为 `false`，并填入 `CLOUD_ENV_ID`，重新执行 `pnpm.cmd run dev:mp-weixin`。

## 文档

- V1 需求与云开发设计：[docs/v1-spec.md](docs/v1-spec.md)
- 开发日志：[docs/dev-log.md](docs/dev-log.md)
