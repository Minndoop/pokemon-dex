#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""纯 Python 生成应用图标 PNG（不依赖 Pillow）。"""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public")

BG = (245, 242, 234)
RED = (198, 40, 40)
WHITE = (255, 253, 249)
INK = (26, 25, 23)


def write_png(path, w, h, pixels):
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw.extend(pixels[y * w * 3:(y + 1) * w * 3])
    comp = zlib.compress(bytes(raw), 9)

    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", ihdr))
        f.write(chunk(b"IDAT", comp))
        f.write(chunk(b"IEND", b""))


def render(size, ss=2):
    w = h = size * ss
    buf = bytearray(w * h * 3)
    cx = cy = w / 2
    R = w * 0.39
    band = R * 0.135
    ring = R * 0.13
    r1 = R * 0.29
    r2 = R * 0.20
    r3 = R * 0.085
    corner = w * 0.22

    for y in range(h):
        for x in range(w):
            dx, dy = x - cx + 0.5, y - cy + 0.5
            r = math.hypot(dx, dy)
            col = BG
            # 圆角矩形判定
            qx = min(x + 0.5, w - x - 0.5)
            qy = min(y + 0.5, h - y - 0.5)
            inside_card = qx > corner - 1 or qy > corner - 1 or math.hypot(qx - corner, qy - corner) < corner
            if not inside_card:
                col = (0, 0, 0)
                buf[(y * w + x) * 3:(y * w + x) * 3 + 3] = bytes(col)
                continue
            if r <= R:
                if r >= R - ring:
                    col = INK
                elif abs(dy) <= band / 2:
                    col = INK
                elif dy < 0:
                    col = RED
                else:
                    col = WHITE
            if r <= r1:
                col = INK
            if r <= r2:
                col = WHITE
            if r <= r3:
                col = INK
            buf[(y * w + x) * 3:(y * w + x) * 3 + 3] = bytes(col)

    # 下采样（box filter），圆角外像素按背景处理
    out = bytearray(size * size * 3)
    for y in range(size):
        for x in range(size):
            rs = gs = bs = 0
            for j in range(ss):
                row = (y * ss + j) * w
                for i in range(ss):
                    o = (row + x * ss + i) * 3
                    pr, pg, pb = buf[o], buf[o + 1], buf[o + 2]
                    if (pr, pg, pb) == (0, 0, 0):
                        pr, pg, pb = BG
                    rs += pr
                    gs += pg
                    bs += pb
            n = ss * ss
            o = (y * size + x) * 3
            out[o] = rs // n
            out[o + 1] = gs // n
            out[o + 2] = bs // n
    return out


for size in (192, 512):
    px = render(size)
    write_png(os.path.join(OUT, "icon-%d.png" % size), size, size, px)
    print("icon-%d.png" % size)
