# Flow 混剪素材卡槽说明

把 Google Flow 生成的竖屏 `9:16`、`1080p`（建议 `4~5s`）视频放进本目录即可。
未放入素材时，Remotion 会自动启用高质感动效兜底；放入后直接重新渲染，工程会自动检测并无缝混剪！

## 卡槽文件清单

| 文件名 | 对应分镜 | 必填/可选 | 内容说明 |
|---|---|---|---|
| `hook.mp4` | 镜头 1（0–4s） | 必跑推荐 | 深夜电竞桌玩家看手机无奈摇头（Text to Video） |
| `ready.mp4` | 镜头 5 后半（~25–27s） | 必跑推荐 | 手机亮翠绿通知 → 戴耳机手放机械键盘开冲（Text to Video） |
| `logo.mp4` | 镜头 6 片尾（~27–32s） | 可选加餐 | 靛紫翠绿能量粒子聚拢成 `avatar-512.png` 发光手柄（Frames to Video，尾帧上传 `assets/avatar-512.png`） |

> 完整英文 Prompt 见仓库根目录 [`docs/video-plan.md`](../../docs/video-plan.md)。

## 放入素材后的操作

```bash
cd promo-video
npm run render
```

`npm run render` 会自动运行 `sync-clips` 把本目录的视频同步至 `public/clips/` 并刷新 `src/generated/clips-manifest.ts`，无需手动改代码！
输出成片路径：`promo-video/out/ready-lema-douyin-promo.mp4`

如需先查看预览关键帧：

```bash
cd promo-video
npm run stills
```

> 说明：本目录的 `.mp4` / `.mov` 文件已被根 `.gitignore` 忽略，不会污染 Git 仓库。
