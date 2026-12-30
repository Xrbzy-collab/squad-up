#!/usr/bin/env python3
"""纯标准库合成轻盈、短促、无版权风险的 UI / 动效音效（不含任何 BGM）。"""

from __future__ import annotations

import math
import random
import struct
import wave
from pathlib import Path
from typing import List

SAMPLE_RATE = 44100
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "sfx"


def save_wav(filename: str, samples: List[float]) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / filename
    with wave.open(str(path), "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for s in samples:
            clamped = max(-0.98, min(0.98, s))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wf.writeframes(bytes(frames))
    print(f"生成音效: {filename} ({len(samples) / SAMPLE_RATE * 1000:.0f}ms)")


def make_tap() -> List[float]:
    dur = 0.058
    n = int(SAMPLE_RATE * dur)
    out: List[float] = []
    for i in range(n):
        t = i / SAMPLE_RATE
        freq = 920.0 - 480.0 * (t / dur)
        env = math.exp(-t * 58.0) * (1.0 - math.exp(-t * 700.0))
        val = math.sin(2.0 * math.pi * freq * t) * env * 0.72
        out.append(val)
    return out


def make_pop() -> List[float]:
    dur = 0.12
    n = int(SAMPLE_RATE * dur)
    out: List[float] = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        freq = 360.0 + 440.0 * (p ** 0.7)
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        env = math.sin(math.pi * min(1.0, p * 1.15)) * math.exp(-t * 14.0)
        val = math.sin(phase) * env * 0.68
        out.append(val)
    return out


def make_notify() -> List[float]:
    dur = 0.28
    n = int(SAMPLE_RATE * dur)
    out = [0.0] * n
    notes = [(0.0, 880.0, 0.16), (0.095, 1174.66, 0.18)]
    for start, freq, length in notes:
        s_idx = int(start * SAMPLE_RATE)
        l_idx = int(length * SAMPLE_RATE)
        for j in range(l_idx):
            idx = s_idx + j
            if idx >= n:
                break
            t = j / SAMPLE_RATE
            env = math.exp(-t * 17.0) * (1.0 - math.exp(-t * 520.0))
            tone = (
                math.sin(2.0 * math.pi * freq * t)
                + 0.22 * math.sin(2.0 * math.pi * freq * 2.0 * t)
            )
            out[idx] += tone * env * 0.45
    return out


def make_ready() -> List[float]:
    dur = 0.36
    n = int(SAMPLE_RATE * dur)
    out = [0.0] * n
    # 明亮上升 C5 -> E5 -> G5 -> C6 确认和弦
    notes = [
        (0.0, 523.25, 0.24),
        (0.055, 659.25, 0.24),
        (0.11, 783.99, 0.25),
        (0.165, 1046.5, 0.19),
    ]
    for start, freq, length in notes:
        s_idx = int(start * SAMPLE_RATE)
        l_idx = int(length * SAMPLE_RATE)
        for j in range(l_idx):
            idx = s_idx + j
            if idx >= n:
                break
            t = j / SAMPLE_RATE
            env = math.exp(-t * 12.0) * (1.0 - math.exp(-t * 460.0))
            tone = (
                math.sin(2.0 * math.pi * freq * t)
                + 0.16 * math.sin(2.0 * math.pi * freq * 2.0 * t)
            )
            out[idx] += tone * env * 0.34
    return out


def make_whoosh() -> List[float]:
    dur = 0.22
    n = int(SAMPLE_RATE * dur)
    rng = random.Random(42)
    out: List[float] = []
    low = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        noise = rng.uniform(-1.0, 1.0)
        # 简易滑动低通模拟空气呼啸
        alpha = 0.06 + 0.32 * math.sin(math.pi * p)
        low = low + alpha * (noise - low)
        env = (math.sin(math.pi * p) ** 1.6) * 0.55
        out.append(low * env)
    return out


def main() -> None:
    save_wav("tap.wav", make_tap())
    save_wav("pop.wav", make_pop())
    save_wav("notify.wav", make_notify())
    save_wav("ready.wav", make_ready())
    save_wav("whoosh.wav", make_whoosh())


if __name__ == "__main__":
    main()
