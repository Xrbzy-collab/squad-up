#!/usr/bin/env python3
"""使用 edge-tts 按 6 段分镜生成自然男声旁白，并用 mutagen 计算精确帧数与短字幕时间轴。"""

from __future__ import annotations

import asyncio
import json
import math
import shutil
import subprocess
from pathlib import Path
from typing import List, Dict, Any

import edge_tts
from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public" / "audio"
OUT_TS = ROOT / "src" / "generated" / "voiceover-timing.ts"

FPS = 30
VOICE = "zh-CN-YunjianNeural"
RATE = "+28%"
LEAD_FRAMES = 3

SCENES: List[Dict[str, Any]] = [
    {
        "id": "hook",
        "filename": "vo-1-hook.mp3",
        "text": "开黑凑人还在群里刷屏？三秒发车，全员准时上线！",
        "tailFrames": 12,
        "cues": [
            {"text": "开黑凑人还在群里刷屏？", "highlight": "群里刷屏"},
            {"text": "三秒发车，全员准时上线！", "highlight": "三秒发车"},
        ],
    },
    {
        "id": "squad",
        "filename": "vo-2-squad.mp3",
        "text": "固定开黑小队，一次入队，队友发车首页实时直达，零延迟秒切。",
        "tailFrames": 8,
        "cues": [
            {"text": "固定开黑小队，一次入队", "highlight": "固定开黑小队"},
            {"text": "队友发车首页实时直达，零延迟秒切", "highlight": "零延迟秒切"},
        ],
    },
    {
        "id": "create",
        "filename": "vo-3-create.mp3",
        "text": "内置三角洲、LOL、瓦，还能一键添加 CS2、王者、剧本杀、羽毛球等十八项活动，支持二到二十人定制和一键个人默认！",
        "tailFrames": 8,
        "cues": [
            {"text": "内置三角洲、LOL、瓦", "highlight": "三角洲、LOL、瓦"},
            {"text": "一键添加 CS2、王者、剧本杀等\n十八项常用活动", "highlight": "十八项常用活动"},
            {"text": "支持 2~20 人定制\n和一键个人默认！", "highlight": "2~20 人定制"},
        ],
    },
    {
        "id": "clipboard",
        "filename": "vo-4-clipboard.mp3",
        "text": "群里复制口令，切回小程序自动识别，底部浮条一键上车。",
        "tailFrames": 8,
        "cues": [
            {"text": "群里复制口令，切回小程序自动识别", "highlight": "自动识别"},
            {"text": "底部浮条一键上车", "highlight": "一键上车"},
        ],
    },
    {
        "id": "ready",
        "filename": "vo-5-ready.mp3",
        "text": "满员自动顺位候补，开黑前微信服务通知准时叫醒，房主一键 Ready 点名，全员就位立刻开冲！",
        "tailFrames": 24,
        "cues": [
            {"text": "满员自动顺位候补", "highlight": "自动顺位候补"},
            {"text": "开黑前微信服务通知准时叫醒", "highlight": "微信服务通知"},
            {"text": "房主一键 Ready 点名", "highlight": "Ready 点名"},
            {"text": "全员就位立刻开冲！", "highlight": "立刻开冲"},
        ],
    },
    {
        "id": "outro",
        "filename": "vo-6-outro.mp3",
        "text": "Ready 了吗，专为熟人开黑打造的轻量神器。下一版想加什么功能，评论区直接敲！",
        "tailFrames": 20,
        "cues": [
            {"text": "Ready 了吗\n专为熟人开黑打造的轻量神器", "highlight": "Ready 了吗"},
            {"text": "下一版想加什么功能\n评论区直接敲！", "highlight": "评论区直接敲"},
        ],
    },
]


def find_ffmpeg() -> str | None:
    system_ff = shutil.which("ffmpeg")
    if system_ff:
        return system_ff
    remotion_dir = ROOT / "node_modules" / "@remotion"
    if remotion_dir.exists():
        for name in ("ffmpeg", "ffmpeg.exe"):
            for candidate in remotion_dir.glob(f"compositor-*/{name}"):
                if candidate.is_file():
                    return str(candidate)
    return None


def trim_silence(path: Path, ffmpeg_bin: str | None) -> None:
    if not ffmpeg_bin:
        return
    import re

    probe = subprocess.run(
        [
            ffmpeg_bin,
            "-i",
            str(path),
            "-af",
            "silencedetect=noise=-38dB:d=0.10",
            "-f",
            "null",
            "-",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        text=True,
    )
    stderr = probe.stderr or ""
    dur_m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", stderr)
    if not dur_m:
        return
    total_dur = int(dur_m.group(1)) * 3600 + int(dur_m.group(2)) * 60 + float(dur_m.group(3))

    starts = [float(x) for x in re.findall(r"silence_start:\s*([0-9.]+)", stderr)]
    ends = [float(x) for x in re.findall(r"silence_end:\s*([0-9.]+)", stderr)]

    trim_start = 0.0
    if starts and ends and starts[0] <= 0.05:
        trim_start = max(0.0, ends[0] - 0.03)

    trim_end = total_dur
    if starts and ends and len(starts) == len(ends) and ends[-1] >= total_dur - 0.08:
        trim_end = min(total_dur, starts[-1] + 0.07)

    if trim_end - trim_start < 0.4 or (trim_start <= 0.02 and total_dur - trim_end <= 0.05):
        return

    tmp = path.with_suffix(".trimmed.mp3")
    cmd = [
        ffmpeg_bin,
        "-y",
        "-ss",
        f"{trim_start:.3f}",
        "-to",
        f"{trim_end:.3f}",
        "-i",
        str(path),
        "-codec:a",
        "libmp3lame",
        "-b:a",
        "96k",
        str(tmp),
    ]
    res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if res.returncode == 0 and tmp.exists() and tmp.stat().st_size > 512:
        tmp.replace(path)
    elif tmp.exists():
        tmp.unlink()


def char_weight(text: str) -> float:
    """估算口语阅读权重，标点略短、字母数字略紧凑。"""
    total = 0.0
    for ch in text:
        if ch in "\n \t":
            continue
        if ch in "，、；：！？。~":
            total += 0.35
        elif ch.isascii() and ch.isalnum():
            total += 0.65
        else:
            total += 1.0
    return max(total, 1.0)


async def synthesize_one(text: str, out_path: Path, max_retries: int = 3) -> None:
    last_err: Exception | None = None
    for attempt in range(1, max_retries + 1):
        try:
            communicate = edge_tts.Communicate(text=text, voice=VOICE, rate=RATE)
            await communicate.save(str(out_path))
            if out_path.exists() and out_path.stat().st_size > 512:
                return
            raise RuntimeError(f"生成音频为空或过小: {out_path}")
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            print(f"[重试 {attempt}/{max_retries}] {out_path.name}: {exc}")
            await asyncio.sleep(1.2 * attempt)
    raise RuntimeError(f"生成失败 {out_path.name}: {last_err}")


def build_subtitles(
    cues: List[Dict[str, str]], lead_frames: int, audio_frames: int
) -> List[Dict[str, Any]]:
    weights = [char_weight(c["text"]) for c in cues]
    total_weight = sum(weights)
    subs: List[Dict[str, Any]] = []
    acc = 0.0
    for idx, cue in enumerate(cues):
        start_ratio = acc / total_weight
        acc += weights[idx]
        end_ratio = acc / total_weight
        sf = lead_frames + int(round(start_ratio * audio_frames))
        ef = lead_frames + int(round(end_ratio * audio_frames))
        if idx == len(cues) - 1:
            ef = lead_frames + audio_frames + 8
        if ef <= sf:
            ef = sf + 12
        subs.append(
            {
                "text": cue["text"],
                "highlight": cue.get("highlight", ""),
                "startFrame": sf,
                "endFrame": ef,
            }
        )
    return subs


async def main() -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    OUT_TS.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg_bin = find_ffmpeg()
    print(f"ffmpeg 静音裁剪: {ffmpeg_bin or '未找到，跳过裁剪'}")

    timeline: List[Dict[str, Any]] = []
    cursor = 0

    for scene in SCENES:
        out_path = AUDIO_DIR / scene["filename"]
        print(f"生成配音: {scene['filename']} -> {scene['text']}")
        await synthesize_one(scene["text"], out_path)
        trim_silence(out_path, ffmpeg_bin)

        mp3 = MP3(str(out_path))
        duration_sec = float(mp3.info.length)
        audio_frames = math.ceil(duration_sec * FPS)
        duration_frames = LEAD_FRAMES + audio_frames + int(scene["tailFrames"])
        subtitles = build_subtitles(scene["cues"], LEAD_FRAMES, audio_frames)

        # 确保最后一条字幕不越界超出当前场景
        if subtitles:
            subtitles[-1]["endFrame"] = min(
                subtitles[-1]["endFrame"], duration_frames - 2
            )

        timeline.append(
            {
                "id": scene["id"],
                "audioFile": f"audio/{scene['filename']}",
                "startFrame": cursor,
                "durationInFrames": duration_frames,
                "audioDurationSec": round(duration_sec, 3),
                "audioFrames": audio_frames,
                "leadFrames": LEAD_FRAMES,
                "subtitles": subtitles,
            }
        )
        print(
            f"  -> 时长 {duration_sec:.2f}s ({audio_frames}f), 场景区间 "
            f"[{cursor}, {cursor + duration_frames}) 共 {duration_frames}f"
        )
        cursor += duration_frames

    ts_content = (
        "// 此文件由 scripts/generate-voiceover.py 自动生成，请勿手动编辑\n"
        f"export const FPS = {FPS};\n"
        f"export const TOTAL_DURATION_FRAMES = {cursor};\n\n"
        "export interface SubtitleCue {\n"
        "  text: string;\n"
        "  highlight: string;\n"
        "  startFrame: number;\n"
        "  endFrame: number;\n"
        "}\n\n"
        "export interface SceneTiming {\n"
        "  id: 'hook' | 'squad' | 'create' | 'clipboard' | 'ready' | 'outro';\n"
        "  audioFile: string;\n"
        "  startFrame: number;\n"
        "  durationInFrames: number;\n"
        "  audioDurationSec: number;\n"
        "  audioFrames: number;\n"
        "  leadFrames: number;\n"
        "  subtitles: SubtitleCue[];\n"
        "}\n\n"
        f"export const SCENES_TIMING: SceneTiming[] = {json.dumps(timeline, ensure_ascii=False, indent=2)};\n"
    )
    OUT_TS.write_text(ts_content, encoding="utf-8")
    print(
        f"\n完成! 总帧数 {cursor}f ({cursor / FPS:.2f}s) -> {OUT_TS.relative_to(ROOT)}"
    )


if __name__ == "__main__":
    asyncio.run(main())
