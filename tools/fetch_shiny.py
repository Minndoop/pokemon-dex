#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""下载全部宝可梦的异色图标到 public/sprites/shiny/（离线可用）。"""
import json
import os
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(ROOT, "public", "sprites", "shiny")
BASES = [
    "https://gcore.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/shiny/",
    "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/shiny/",
]


def grab(pid):
    dest = os.path.join(DEST, "%d.png" % pid)
    if os.path.exists(dest) and os.path.getsize(dest) > 200:
        return pid, "cached"
    for attempt in range(4):
        url = BASES[attempt % len(BASES)] + "%d.png" % pid
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "dex/1.0", "Connection": "close"})
            with urllib.request.urlopen(req, timeout=45) as r:
                data = r.read()
            if len(data) < 200:
                raise ValueError("too small")
            with open(dest, "wb") as f:
                f.write(data)
            return pid, "ok"
        except Exception:  # noqa: BLE001
            time.sleep(1.2 * (attempt + 1))
    return pid, "fail"


def main():
    os.makedirs(DEST, exist_ok=True)
    idx = json.load(open(os.path.join(ROOT, "public", "data", "index.json"), encoding="utf-8"))
    ids = [p["id"] for p in idx]
    ok = fail = 0
    fails = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for pid, status in pool.map(grab, ids):
            if status == "fail":
                fail += 1
                fails.append(pid)
            else:
                ok += 1
    print("shiny sprite: ok=%d fail=%d" % (ok, fail))
    if fails:
        print("failed ids:", fails[:30])


if __name__ == "__main__":
    main()
