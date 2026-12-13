# -*- coding: utf-8 -*-
"""生成「地图 · 路段遭遇」数据。

输入：raw/ 下的 PokéAPI CSV
输出：public/data/routes/kanto.json
  按 地点 → 版本 → 遭遇条目 组织，条目含 宝可梦 / 遭遇方式 / 等级区间 / 槽位权重
用法：python3 tools/build_routes.py
"""
import csv
import json
import os
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
OUT = os.path.join(ROOT, "public", "data", "routes", "kanto.json")

# 本图覆盖的版本（火红 / 叶绿）
VERSIONS = [
    ("firered", {"zh": "火红", "ja": "ファイアレッド", "en": "FireRed"}),
    ("leafgreen", {"zh": "叶绿", "ja": "リーフグリーン", "en": "LeafGreen"}),
]

# 关都本土（有地图坐标），其余（七之岛等）归入 offmap
MAINLAND = [
    "pallet-town", "viridian-city", "pewter-city", "cerulean-city", "vermilion-city",
    "lavender-town", "celadon-city", "fuchsia-city", "saffron-city", "cinnabar-island",
    "indigo-plateau",
    "kanto-route-1", "kanto-route-2", "kanto-route-3", "kanto-route-4", "kanto-route-5",
    "kanto-route-6", "kanto-route-7", "kanto-route-8", "kanto-route-9", "kanto-route-10",
    "kanto-route-11", "kanto-route-12", "kanto-route-13", "kanto-route-14", "kanto-route-15",
    "kanto-route-16", "kanto-route-17", "kanto-route-18", "kanto-sea-route-19",
    "kanto-sea-route-20", "kanto-sea-route-21", "kanto-route-22", "kanto-route-23",
    "kanto-route-24", "kanto-route-25",
    "viridian-forest", "mt-moon", "rock-tunnel", "pokemon-tower", "pokemon-mansion",
    "kanto-power-plant", "seafoam-islands", "cerulean-cave", "kanto-victory-road-2",
    "digletts-cave", "kanto-safari-zone", "ss-anne",
    "kanto-underground-path",
]

METHOD_ORDER = [
    "walk", "surf", "old-rod", "good-rod", "super-rod", "rock-smash",
    "gift", "gift-egg", "static", "npc-trade", "pokeflute", "roaming-grass",
    "interact", "only-one",
]


def rows(name):
    with open(os.path.join(RAW, name + ".csv"), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def num(v, d=None):
    try:
        return int(v)
    except (TypeError, ValueError):
        return d


def group_of(key):
    if "-route-" in key or key.startswith("kanto-sea-route"):
        return "sea" if "sea-route" in key else "route"
    if key.endswith("-city") or key.endswith("-town") or key.endswith("-island") or key.endswith("-plateau"):
        return "city"
    return "cave"


def main():
    versions = {r["identifier"]: num(r["id"]) for r in rows("versions")}
    methods = {r["id"]: r["identifier"] for r in rows("encounter_methods")}
    slots = {r["id"]: r for r in rows("encounter_slots")}
    areas = {r["id"]: r for r in rows("location_areas")}
    locations = {r["id"]: r for r in rows("locations")}

    with open(os.path.join(ROOT, "public", "data", "locations.json"), encoding="utf-8") as f:
        loc_names = json.load(f)  # 已含 中文 / 日文 补全

    vid2key = {versions[k]: k for k, _ in VERSIONS if k in versions}
    buckets = defaultdict(lambda: defaultdict(list))

    for r in rows("encounters"):
        vid = r["version_id"]
        vkey = vid2key.get(num(vid))
        if not vkey:
            continue
        area = areas.get(r["location_area_id"])
        if not area:
            continue
        loc = locations.get(area["location_id"])
        if not loc:
            continue
        slot = slots.get(r["encounter_slot_id"])
        if not slot:
            continue
        method = methods.get(slot["encounter_method_id"])
        rec = (
            num(r["pokemon_id"]),
            method,
            num(r["min_level"], 0),
            num(r["max_level"], 0),
            num(slot["rarity"], 0),
            area["id"],
            area["identifier"] or "",
        )
        lst = buckets[loc["identifier"]][vkey]
        if rec not in lst:
            lst.append(rec)

    out_areas = {}
    for key, per_ver in buckets.items():
        meta = loc_names.get(str(next(l["id"] for l in locations.values() if l["identifier"] == key)), {})
        enc = {}
        for vkey, recs in per_ver.items():
            recs.sort(
                key=lambda x: (
                    METHOD_ORDER.index(x[1]) if x[1] in METHOD_ORDER else 99,
                    -x[4],
                    x[0],
                )
            )
            enc[vkey] = [
                {"p": p, "m": m, "lo": lo, "hi": hi, "r": rar, "aid": aid, "a": aname}
                for (p, m, lo, hi, rar, aid, aname) in recs
            ]
        out_areas[key] = {
            "key": key,
            "name": meta.get("name", {"en": key}),
            "group": group_of(key),
            "onMap": key in MAINLAND,
            "enc": enc,
        }

    # 补上纯通路地点（无野生遭遇），保证地图上的名字能正常显示
    id_by_key = {l["identifier"]: l["id"] for l in locations.values()}
    for key in MAINLAND:
        if key in out_areas:
            continue
        meta = loc_names.get(str(id_by_key.get(key)), {})
        out_areas[key] = {
            "key": key,
            "name": meta.get("name", {"en": key}),
            "group": group_of(key),
            "onMap": True,
            "enc": {},
        }

    payload = {
        "game": "firered-leafgreen",
        "versions": [{"key": k, "name": n} for k, n in VERSIONS],
        "methodOrder": METHOD_ORDER,
        "areas": out_areas,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    n_main = sum(1 for a in out_areas.values() if a["onMap"])
    n_rows = sum(len(v) for a in out_areas.values() for v in a["enc"].values())
    print(f"地点 {len(out_areas)}（地图内 {n_main}），遭遇条目 {n_rows}")
    print(f"输出 {OUT} {os.path.getsize(OUT) / 1024:.0f} KB")


if __name__ == "__main__":
    main()
