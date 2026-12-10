#!/usr/bin/env python3
"""攻略构建器：把紧凑的内容清单展开成带三语名称的攻略 JSON。

清单里只写中文名，日/英文名从站内数据集（items / moves / index / locations）反查，
保证攻略里出现的道具名与「道具」页、招式名与「招式」页完全一致。
查不到的名字会打印出来，需要补 ALIAS 或显式给出三语。
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "public", "data")
OUT = os.path.join(DATA, "guides")
os.makedirs(OUT, exist_ok=True)


def load(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        return json.load(f)


ITEMS = load("items.json")
MOVES = load("moves.json")
INDEX = load("index.json")
LOCS = load("locations.json")

# 名字索引：中文 -> 名称对象
ITEM_BY_ZH = {}
for v in ITEMS.values():
    zh = (v.get("name") or {}).get("zh")
    if zh:
        ITEM_BY_ZH.setdefault(zh, v["name"])

MOVE_BY_ZH = {}
for v in MOVES.values():
    zh = (v.get("name") or {}).get("zh")
    if zh:
        MOVE_BY_ZH.setdefault(zh, v["name"])

POKE_BY_ZH = {}
for p in INDEX:
    zh = (p.get("name") or {}).get("zh")
    if zh:
        POKE_BY_ZH.setdefault(zh, p["name"])

LOC_BY_KEY = {v.get("key"): v["name"] for v in LOCS.values() if v.get("key")}

# 数据源里个别道具中文名与百科写法不同，做别名
ALIAS = {
    "得文侦测镜": "得文的观测镜",
    "音速自行车": "马赫自行车",
    "越野自行车": "越野自行车",
    "宝可方块盒": "宝可方块盒",
    "集灰袋": "集灰袋",
    "熔岩标志": "熔岩徽章",
    "破旧钓竿": "旧钓竿",
    "厉害钓竿": "厉害钓竿",
    "好钓竿": "好钓竿",
    "开拓区通行证": "开拓区通行证",
    "得文的物品": "得文的物品",
    "得文公司的零件": "得文公司的零件",
}

MISSING = []

# PokéAPI 缺中文名（或整条缺失）的关键道具，手工补三语
LOCAL_NAMES = {
    "宝可梦图鉴": {"zh": "宝可梦图鉴", "ja": "ポケモン図鑑", "en": "Pokédex"},
    "跑步鞋": {"zh": "跑步鞋", "ja": "ランニングシューズ", "en": "Running Shoes"},
    "宝可梦导航器": {"zh": "宝可梦导航器", "ja": "ポケナビ", "en": "PokéNav"},
    "宝可方块盒": {"zh": "宝可方块盒", "ja": "ポロックケース", "en": "Pokéblock Case"},
    "开拓区通行证": {"zh": "开拓区通行证", "ja": "フロンティアパス", "en": "Frontier Pass"},
    "莲叶童子布偶": {"zh": "莲叶童子布偶", "ja": "ハスボー人形", "en": "Lotad Doll"},
    "宝可梦的蛋": {"zh": "宝可梦的蛋", "ja": "ポケモンのタマゴ", "en": "Pokémon Egg"},
    "熔岩徽章": {"zh": "熔岩徽章", "ja": "マグマのしるし", "en": "Magma Emblem"},
    "ＧＯＧＯ护目镜": {"zh": "ＧＯＧＯ护目镜", "ja": "ゴーゴーゴーグル", "en": "Go-Goggles"},
    "无限船票": {"zh": "无限船票", "ja": "むげんのチケット", "en": "Eon Ticket"},
}

# 内容里用的写法 -> LOCAL_NAMES 的键
LOCAL_ALIAS = {
    "GOGO护目镜": "ＧＯＧＯ护目镜",
}


def _norm(s):
    return re.sub(r"[・·/／\s]", "", s or "")


def lookup(name, table, kind):
    """name 可以是字符串（查表）或已是 {zh,ja,en} 对象。"""
    if isinstance(name, dict):
        return name
    # 手工补的三语优先
    key = LOCAL_ALIAS.get(name, name)
    if key in LOCAL_NAMES:
        return LOCAL_NAMES[key]
    # 「妙蛙种子 / 小火龙 / 杰尼龟」这种多选一，逐个解析后用 / 连接
    if "/" in name and kind != "move":
        parts = [p.strip() for p in name.split("/") if p.strip()]
        objs = [lookup(p, table, kind) for p in parts]
        return {l: " / ".join(o.get(l, "") for o in objs) for l in ("zh", "ja", "en")}
    if name in table:
        return table[name]
    alias = ALIAS.get(name)
    if alias and alias in table:
        return table[alias]
    # 宽松匹配：去标点后再比一次
    n = _norm(name)
    for k, v in table.items():
        if _norm(k) == n:
            return v
    MISSING.append(f"{kind}: {name}")
    return {"zh": name}


GROUPS = {
    "序章": {"zh": "序章", "ja": "序章", "en": "Intro"},
    "前期": {"zh": "丰缘 · 前期", "ja": "ホウエン · 前半", "en": "Hoenn · Early"},
    "中期": {"zh": "丰缘 · 中期", "ja": "ホウエン · 中盤", "en": "Hoenn · Mid"},
    "后期": {"zh": "丰缘 · 后期", "ja": "ホウエン · 終盤", "en": "Hoenn · Late"},
    "二周目": {"zh": "二周目", "ja": "クリア後", "en": "Post-game"},
}


def section(loc, group, desc, entries):
    # 同一地点二次到访用 "key#2" 表示，id 加后缀避免冲突
    base, _, seq = loc.partition("#")
    name = LOC_BY_KEY.get(base)
    if not name:
        raise SystemExit(f"未知地点 key: {base}")
    out = []
    for e in entries:
        typ = e[0]
        if typ == "tip":
            out.append({"type": "tip", "how": e[1]})
            continue
        if typ in ("item", "pokemon"):
            _, nm, how = e[0], e[1], e[2]
            qty = e[3] if len(e) > 3 else None
            table = ITEM_BY_ZH if typ == "item" else POKE_BY_ZH
            obj = {"type": typ, "name": lookup(nm, table, typ), "how": how}
            if qty:
                obj["qty"] = qty
            out.append(obj)
            continue
        if typ in ("tm", "hm"):
            _, mv, num, how = e[0], e[1], e[2], e[3]
            mvn = lookup(mv, MOVE_BY_ZH, "move")
            label = "招式学习器" if typ == "tm" else "秘传学习器"
            jlabel = "わざマシン" if typ == "tm" else "ひでんマシン"
            elabel = "TM" if typ == "tm" else "HM"
            out.append({
                "type": "tm",
                "name": {
                    "zh": f"{label}{num:02d} {mvn.get('zh', mv)}",
                    "ja": f"{jlabel}{num:02d} {mvn.get('ja', '')}".strip(),
                    "en": f"{elabel}{num:02d} {mvn.get('en', '')}".strip(),
                },
                "how": how,
                "qty": 1,
            })
            continue
        if typ == "npc":
            _, nm, how = e[0], e[1], e[2]
            out.append({"type": "npc", "name": nm if isinstance(nm, dict) else {"zh": nm}, "how": how})
            continue
        raise SystemExit(f"未知条目类型: {typ}")
    return {
        "id": base + ("-" + seq if seq else ""),
        "group": GROUPS[group],
        "title": name,
        "loc": base,
        "desc": desc,
        "entries": out,
    }


def build(game, gen, source, note, sections):
    doc = {
        "game": game,
        "gen": gen,
        "updated": "2026-12-10",
        "source": source,
        "note": note,
        "sections": [
            section(loc, grp, desc, entries) for loc, grp, desc, entries in sections
        ],
    }
    path = os.path.join(OUT, f"{game}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
    n = sum(len(s["entries"]) for s in doc["sections"])
    print(f"  {game}.json  {len(doc['sections'])} 个地点 / {n} 条  ({os.path.getsize(path)//1024}KB)")
    return doc


if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import guides_content as G

    NOTE = (
        "本攻略按推进顺序排列，每条标注「谁给什么」。带 ✦ 的是秘传学习器/招式机，"
        "带 ◉ 的是可直接获得的宝可梦。隐藏道具未逐格收录。"
    )
    print("构建攻略 ...")
    build("emerald", 3, G.SRC_EMERALD, NOTE, G.EMERALD)
    build("ruby-sapphire", 3, G.SRC_RS, NOTE, G.RS)
    if MISSING:
        print("\n未匹配到的名字（需要补 ALIAS 或改写法）:")
        for m in sorted(set(MISSING)):
            print("  -", m)
    else:
        print("\n所有名称均已匹配到数据集")
