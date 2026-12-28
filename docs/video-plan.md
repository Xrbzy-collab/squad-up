# 抖音宣传片制作方案（「Ready 了吗」快节奏产品宣传片版）

用于跨设备无缝续做（公司 → 家里电脑）。本方案已与 2026-12-28 讨论定稿。

---

## 1. 目标成片规格

- **版本**：先做 1 条 **「快节奏产品宣传片版」**（约 32 秒）
- **画幅与编码**：竖屏 `9:16`、`1080 × 1920 px`、`30fps`、H.264 (`yuv420p`)、AAC `.mp4`
- **UI 版本同步**：严格对齐 **0.1.1 过审版 UI**，不再展示已移除的自由输入备注或自由输入游戏名：
  - 预设游戏：`三角洲 (3人)` / `LOL (5人)` / `瓦 (5人)`
  - 18 项常用游戏/活动目录（`CS2`、`王者荣耀`、`APEX`、`永劫无间`、`和平精英`、`DOTA2`、`金铲铲`、`守望先锋`、`绝地求生`、`英雄联盟手游`、`第五人格`、`鹅鸭杀`、`怪物猎人`、`我的世界`、`桌游聚会`、`剧本杀`、`羽毛球`、`台球`）
  - 预设车队标签（最多选 2 个：`娱乐别压力`、`认真冲分`、`语音开麦`、`缺人速来`、`新手友好`、`准时发车`、`来个补位`、`休闲摸鱼`）
  - 预设小队主题 + 后缀（如 `猛攻小分队` / `深夜车队` / `宿舍五黑队` 等）
  - 人数支持快捷 `2~5` 人或自定义 `2~20` 人 + `设为我的默认`
  - 剪贴板自动识别底部悬浮轻提示条 + 一键进房
  - 满员自动顺位候补 + 开黑前微信定时提醒（`1~120` 分钟）+ 房主一键 Ready 点名
- **配音与音频**：
  - AI 自然男声旁白（推荐 Python `edge-tts` `zh-CN-YunjianNeural`，`rate="+14%"`，按分镜切片生成并用 `mutagen` 测算精确帧数同步）
  - **不内置 BGM**（发抖音时直接在抖音/剪映曲库选热门音乐，避免版权风险并蹭音乐流量）
  - 可叠加极轻的 UI 点击 / 微信通知 / Ready 确认音效（低音量，不压人声、不与抖音 BGM 打架）

---

## 2. 抖音安全区与合规规范

- **安全区预留**：
  - 顶部预留 `>= 170px`（避开顶部搜索/导航栏）
  - 底部预留 `>= 320px`（避开视频文案、话题标签、音乐滚条）
  - 右侧预留 `>= 135px`（避开头像、点赞、评论、收藏、分享栏）
  - 核心手机演示画面与字幕略微左偏居中（例如中心 `x ≈ 515px`），字幕控制在 1~2 行、不低于 `y = 1585px`
- **内容合规**：
  - 定位为轻量约局工具展示/个人自制小工具分享
  - 不贴微信二维码，不写直白导流话术（避免触发抖音外部导流限流）

---

## 3. 完整 6 段分镜脚本（约 32 秒）

| 时段 | 素材来源 | 旁白（自然男声，快节奏） | 画面与动效要点 |
|---|---|---|---|
| **0–4s** | **Flow 镜头 1** + 大字压屏 | 开黑凑人还在群里刷屏？三秒发车，全员准时上线！ | 深夜电竞桌玩家看手机无奈摇头 → 节拍卡点切出 `Ready 了吗` 发光 Logo |
| **4–9s** | Remotion 新版 UI | 固定开黑小队，一次入队，队友发车首页实时直达，零延迟秒切。 | 3D 倾角手机展示首页：`全部` → `猛攻小分队` 平滑秒切，车队卡片滑入 |
| **9–16s** | Remotion 新版 UI | 内置三角洲、LOL、瓦，还能一键添加 CS2、王者、剧本杀、羽毛球等十八项活动，支持二到二十人定制和一键个人默认！ | 新版 `发起约局`：弹出 18 项预设目录勾选 + 点选车队标签（`语音开麦 · 准时发车`）+ `设为我的默认` |
| **16–20s** | Remotion 局部特写 | 群里复制口令，切回小程序自动识别，底部浮条一键上车。 | 局部放大底部悬浮轻提示条 `#5830` 弹簧弹出 → 点击 `进房` |
| **20–27s** | Remotion UI + **Flow 镜头 2** | 满员自动顺位候补，开黑前微信服务通知准时叫醒，房主一键 Ready 点名，全员就位立刻开冲！ | 顶部滑入微信「日程提醒」横幅 → 3 人依次亮绿 `已 Ready` → **硬切 Flow 戴耳机开冲燃点镜头** |
| **27–32s** | Remotion 结尾（或 **Flow 镜头 3**） | Ready 了吗，专为熟人开黑打造的轻量神器。下一版想加什么功能，评论区直接敲！ | 发光 Logo + 核心特性标签 + 抖音安全区互动引导 |

---

## 4. Google Flow 混剪素材清单 & 英文 Prompt

### Flow 参数建议
- **推荐模型**：**`Omni 1.2 Flash`**（当前账号有 1050 额度非常充裕；支持 **1080p/4K**、灵活时长和更强动态表现，不用选仅 720p 的 `Veo 3.1 - Lite`）
- **画幅 / 时长**：Portrait **`9:16`**，每段 **`4~5 秒`**，清晰度 **`1080p`**
- **存放路径**：下载后放入 `promo-video/clips/` 目录（3 段预计消耗 ~45 额度）

### 镜头 1（必跑 · Text to Video → `promo-video/clips/hook.mp4`）
开场痛点氛围：
```text
Vertical 9:16 cinematic shot in a moody dark gaming bedroom at night, deep indigo and subtle purple ambient desk lighting. A young East Asian gamer sits at a glowing PC desk holding a smartphone, looking slightly frustrated and shaking his head gently as he puts the phone face-down on the desk. Shallow depth of field, handheld subtle push-in, ultra crisp 4K commercial look, realistic skin and lighting. Subtle natural room ambiance and soft phone-on-desk thud only. No background music, no spoken dialogue, no text, no logos, no readable phone screen UI.
```

### 镜头 2（必跑 · Text to Video → `promo-video/clips/ready.mp4`）
全员 Ready 开冲燃点：
```text
Vertical 9:16 high-energy commercial close-up in a sleek dark esports setup with deep indigo lighting. A smartphone on the desk suddenly flashes with a vibrant emerald green notification glow reflecting on the desk surface. Immediately, a young East Asian gamer excitedly puts on glowing gaming headphones and places his hand decisively onto a glowing mechanical keyboard ready to play, dynamic quick camera push-in, crisp neon green and indigo rim light, 4K cinema quality. Crisp tactile headphone click and mechanical keyboard sound effects only. No background music, no dialogue, no text, no watermarks.
```

### 镜头 3（可选加餐 · Frames to Video → `promo-video/clips/logo.mp4`）
3D Logo 片尾：在 Flow 中切到 **Frames to Video**，上传仓库里的 [avatar-512.png](../assets/avatar-512.png) 作为 **End Frame（尾帧）**，填入：
```text
Vertical 9:16 sleek dark obsidian and deep indigo background. Luminous indigo and neon emerald green energy particles swirl quickly from the center and crystallize smoothly into the final centered glowing game controller icon with a bright green checkmark. Clean futuristic tech product reveal, smooth motion, subtle electronic whoosh and crisp chime. No background music, no extra text, no watermarks.
```

> **提示**：不要让 Flow 直接生成小程序里的中文界面（会糊字/乱码），所有小程序 UI、字幕和动效都由 Remotion 精准渲染后再与 Flow 镜头混剪。

---

## 5. Remotion 合成工程架构建议

- **目录隔离**：新建 `promo-video/` 子工程（含独立 `package.json`、`src/`、`public/`、`clips/`、`out/`），不污染小程序 `src/`、`cloudfunctions/` 与 `dist/` 构建
- **复用真实视觉规范**：
  - 配色：`#1e1b4b`（深靛蓝）、`#312e81`（主渐变）、`#4f46e5`（高亮紫蓝）、`#22c55e` / `#16a34a`（Ready 荧光绿）、`#f4f6fb`（页面浅灰底）
  - 图标：复制 `assets/avatar-512.png` 至 `promo-video/public/logo.png`
  - UI 组件：按 `src/pages/index/index.vue`、`src/pages/create/index.vue`、`src/pages/room/index.vue` 最新 **0.1.1 版** 1:1 复刻 React 组件
- **渲染建议**：
  - Remotion 配置本机 Chrome 可执行文件路径，避免额外下载 Chromium
  - 渲染 MP4 前先导出每段关键帧 PNG 进行视觉自检（中文字体清晰度、无裁切溢出、抖音安全区无遮挡）
  - 最终成片输出：`promo-video/out/ready-lema-douyin-promo.mp4`
- **仓库卫生**：如在本地安装 `promo-video/node_modules/` 或生成临时预览图，建议在根 `.gitignore` 忽略 `promo-video/node_modules/`、`promo-video/out/`

---

## 6. 回家电脑续做指令

在家里电脑 `git pull` / `git clone` 本仓库后，用 Antigravity 打开仓库目录，直接发这一句即可无缝接棒：

> 看下 `docs/video-plan.md`，接着帮我做抖音快节奏宣传片（Flow 素材我放进 `promo-video/clips/` 了 / 还没跑的话你先搭好 Remotion 工程和配音留好卡槽）
