#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 PokéAPI CSV 原始表构建成前端使用的分块 JSON 数据集。

输出目录: public/data/
  meta.json            世代/游戏/属性/伤害倍率/枚举字典
  index.json           全部宝可梦的轻量索引（列表与搜索用）
  pokemon/<id>.json    单只宝可梦完整详情（按需加载）
  moves.json           全部招式
  items.json           全部道具
  abilities.json       全部特性
  locations.json       地点索引
"""
import csv
import json
import os
import re
import sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from loc_zh import LOC_ZH  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
OUT = os.path.join(ROOT, "public", "data")

L_JA, L_JA_KANA, L_ZH_HANT, L_EN, L_ZH_HANS = 11, 1, 4, 9, 12
LANGS = [(L_ZH_HANS, "zh"), (L_JA, "ja"), (L_EN, "en")]


def rows(name):
    path = os.path.join(RAW, name + ".csv")
    with open(path, newline="", encoding="utf-8") as f:
        yield from csv.DictReader(f)


def clean(text):
    if not text:
        return ""
    text = text.replace("\u00ad", "").replace("\u000c", " ").replace("\ufeff", "")
    text = text.replace("\r\n", " ").replace("\n", " ").replace("\r", " ")
    # 中文/日文之间被数据源插入的空格（如「能 用翅膀」）直接去掉
    text = re.sub(
        r"(?<=[\u3040-\u30ff\u3400-\u9fff\uff01-\uff60])\s+(?=[\u3040-\u30ff\u3400-\u9fff\uff01-\uff60])",
        "",
        text,
    )
    text = re.sub(r"\s{2,}", " ", text)
    return text.strip()


def num(v, default=None):
    if v is None or v == "":
        return default
    try:
        return int(v)
    except ValueError:
        try:
            return float(v)
        except ValueError:
            return default


def pack(mapping, fallback_en=True):
    """把 {lang_id: value} 转成 {zh, ja, en}；缺失时英文兜底。"""
    out = {}
    for lid, key in LANGS:
        v = mapping.get(lid)
        if v:
            out[key] = v
    if fallback_en and "en" not in out:
        v = mapping.get(L_EN)
        if v:
            out["en"] = v
    return out


# ---------------------------------------------------------------- 基础字典
print("读取基础字典 ...")
gen_names = defaultdict(dict)
for r in rows("generation_names"):
    gen_names[num(r["generation_id"])][num(r["local_language_id"])] = clean(r["name"])

type_names = defaultdict(dict)
for r in rows("type_names"):
    type_names[num(r["type_id"])][num(r["local_language_id"])] = clean(r["name"])

stat_names = defaultdict(dict)
for r in rows("stat_names"):
    stat_names[num(r["stat_id"])][num(r["local_language_id"])] = clean(r["name"])

method_names = defaultdict(dict)
for r in rows("move_method_prose") if os.path.exists(os.path.join(RAW, "move_method_prose.csv")) else []:
    pass
method_ident = {num(r["id"]): r["identifier"] for r in rows("pokemon_move_methods")}

damage_ident = {num(r["id"]): r["identifier"] for r in rows("move_damage_classes")}

trigger_ident = {num(r["id"]): r["identifier"] for r in rows("evolution_triggers")}

efficacy = defaultdict(dict)
for r in rows("type_efficacy"):
    efficacy[num(r["damage_type_id"])][num(r["target_type_id"])] = num(r["damage_factor"], 100) / 100

region_names = defaultdict(dict)
for r in rows("region_names"):
    region_names[num(r["region_id"])][num(r["local_language_id"])] = clean(r["name"])

# ---------------------------------------------------------------- 版本与图鉴
version_group = {num(r["id"]): {"gen": num(r["generation_id"]), "key": r["identifier"]}
                 for r in rows("version_groups")}

version_names = defaultdict(dict)
for r in rows("version_names"):
    version_names[num(r["version_id"])][num(r["local_language_id"])] = clean(r["name"])

versions = defaultdict(list)
for r in rows("versions"):
    vid, vgid = num(r["id"]), num(r["version_group_id"])
    if vgid not in version_group:
        continue
    versions[vgid].append({
        "id": vid,
        "key": r["identifier"],
        "name": pack(version_names.get(vid, {})),
    })

pokedex_names = defaultdict(dict)
for r in rows("pokedex_prose"):
    pokedex_names[num(r["pokedex_id"])][num(r["local_language_id"])] = clean(r["name"])

vg_pokedex = defaultdict(list)
for r in rows("pokedex_version_groups"):
    vg_pokedex[num(r["version_group_id"])].append(num(r["pokedex_id"]))

# ---------------------------------------------------------------- 宝可梦
print("读取宝可梦 ...")
species = {}
for r in rows("pokemon_species"):
    sid = num(r["id"])
    species[sid] = {
        "id": sid,
        "key": r["identifier"],
        "gen": num(r["generation_id"]),
        "chain": num(r["evolution_chain_id"]),
        "from": num(r["evolves_from_species_id"]),
        "legendary": r["is_legendary"] == "1",
        "mythical": r["is_mythical"] == "1",
        "baby": r["is_baby"] == "1",
        "capture": num(r["capture_rate"]),
        "hatch": num(r["hatch_counter"]),
        "genderRate": num(r["gender_rate"]),
    }

sp_names = defaultdict(dict)
sp_genus = defaultdict(dict)
for r in rows("pokemon_species_names"):
    sid = num(r["pokemon_species_id"])
    lid = num(r["local_language_id"])
    if lid in dict(LANGS) or lid == L_JA_KANA:
        key = dict(LANGS).get(lid, "ja")
        sp_names[sid][key] = clean(r["name"])
        g = clean(r.get("genus"))
        if g:
            sp_genus[sid][key] = g

# 图鉴编号
dex_numbers = defaultdict(dict)
pokedex_key = {num(r["id"]): r["identifier"] for r in rows("pokedexes")}
for r in rows("pokemon_dex_numbers"):
    dex_numbers[num(r["species_id"])][pokedex_key.get(num(r["pokedex_id"]), "?")] = num(r["pokedex_number"])

# 版本形态（只有默认形态参与主流程）
poke_species = {}
poke_types = defaultdict(dict)
poke_stats = defaultdict(dict)
poke_abilities = defaultdict(list)
for r in rows("pokemon"):
    pid = num(r["id"])
    poke_species[pid] = {"sid": num(r["species_id"]), "default": r["is_default"] == "1",
                         "h": num(r["height"]), "w": num(r["weight"]), "key": r["identifier"]}
for r in rows("pokemon_types"):
    poke_types[num(r["pokemon_id"])][num(r["slot"])] = num(r["type_id"])
for r in rows("pokemon_stats"):
    poke_stats[num(r["pokemon_id"])][num(r["stat_id"])] = num(r["base_stat"])
for r in rows("pokemon_abilities"):
    poke_abilities[num(r["pokemon_id"])].append(
        (num(r["slot"]), num(r["ability_id"]), r["is_hidden"] == "1"))

# 属性文本（存成详细版种族的 flavor 文本，优先较新版本）
sp_flavor = defaultdict(dict)
for r in rows("pokemon_species_flavor_text"):
    sid = num(r["species_id"])
    lid = num(r["language_id"])
    key = dict(LANGS).get(lid)
    if not key:
        continue
    txt = clean(r["flavor_text"])
    if txt:
        sp_flavor[sid][key] = txt  # 后出现的覆盖先出现的（CSV 大致按版本递增）

# 特性
print("读取特性与道具 ...")
ability_names = defaultdict(dict)
ability_desc = defaultdict(dict)
for r in rows("ability_names"):
    lid = num(r["local_language_id"])
    key = dict(LANGS).get(lid, "ja" if lid == L_JA_KANA else None)
    if key:
        ability_names[num(r["ability_id"])][key] = clean(r["name"])
for r in rows("ability_flavor_text"):
    lid = num(r["language_id"])
    key = dict(LANGS).get(lid)
    if key:
        ability_desc[num(r["ability_id"])][key] = clean(r["flavor_text"])

abilities = {}
for aid, names in ability_names.items():
    abilities[aid] = {"id": aid, "name": names, "desc": ability_desc.get(aid, {})}

# 道具
item_names = defaultdict(dict)
for r in rows("item_names"):
    lid = num(r["local_language_id"])
    key = dict(LANGS).get(lid, "ja" if lid == L_JA_KANA else None)
    if key:
        item_names[num(r["item_id"])][key] = clean(r["name"])
# Pokémon/道具官方中文名补全（PokéAPI 缺 zh 的少数道具）
ITEM_ZH = {
    "bike-voucher": "兑换券",
    "bicycle": "自行车",
    "tri-pass": "三岛通行船券",
    "rainbow-pass": "彩虹通行船券",
    "ruby": "红宝石（七岛）",
    "sapphire": "蓝宝石（七岛）",
    "oaks-parcel": "大木的包裹",
    "parcel": "包裹",
    "fame-checker": "声音记录器",
    "berry-pouch": "树果袋",
    "teachy-tv": "教学电视",
    "powder-jar": "树果粉罐",
    "ss-ticket": "船票",
}

# Pokémon/道具官方中文名补全（PokéAPI 缺 zh 的少数道具）
ITEM_ZH = {
    "bike-voucher": "兑换券",
    "bicycle": "自行车",
    "tri-pass": "三岛通行船券",
    "rainbow-pass": "彩虹通行船券",
    "ruby": "红宝石（七岛）",
    "sapphire": "蓝宝石（七岛）",
    "oaks-parcel": "大木的包裹",
    "parcel": "包裹",
    "fame-checker": "声音记录器",
    "berry-pouch": "树果袋",
    "teachy-tv": "教学电视",
    "powder-jar": "树果粉罐",
    "ss-ticket": "船票",
}

item_desc = defaultdict(dict)
for r in rows("item_flavor_text"):
    lid = num(r["language_id"])
    key = dict(LANGS).get(lid)
    if key:
        item_desc[num(r["item_id"])][key] = clean(r["flavor_text"])
item_prose = defaultdict(dict)
for r in rows("item_prose"):
    lid = num(r["local_language_id"])
    key = dict(LANGS).get(lid)
    if key:
        item_prose[num(r["item_id"])][key] = clean(r["effect"])

item_meta = {}
for r in rows("items"):
    iid = num(r["id"])
    item_meta[iid] = {"id": iid, "key": r["identifier"], "cat": num(r["category_id"]),
                      "cost": num(r["cost"], 0), "fling": num(r["fling_power"])}
item_gen = defaultdict(set)
for r in rows("item_game_indices"):
    item_gen[num(r["item_id"])].add(num(r["generation_id"]))

cat_names = defaultdict(dict)
for r in rows("item_category_prose"):
    lid = num(r["local_language_id"])
    key = dict(LANGS).get(lid)
    if key:
        cat_names[num(r["item_category_id"])][key] = clean(r["name"])

for iid, meta in item_meta.items():
    if meta["key"] in ITEM_ZH:
        item_names[iid].setdefault("zh", ITEM_ZH[meta["key"]])
        item_names[iid]["zh"] = ITEM_ZH[meta["key"]]

for iid, meta in item_meta.items():
    if meta["key"] in ITEM_ZH:
        item_names[iid].setdefault("zh", ITEM_ZH[meta["key"]])
        item_names[iid]["zh"] = ITEM_ZH[meta["key"]]

items = {}
for iid, meta in item_meta.items():
    names = item_names.get(iid, {})
    if not names:
        continue
    gens = sorted(g for g in item_gen.get(iid, set()) if g)
    items[iid] = {
        "id": iid, "key": meta["key"], "name": names,
        "desc": item_desc.get(iid, {}), "effect": item_prose.get(iid, {}),
        "cat": meta["cat"], "catName": cat_names.get(meta["cat"], {}),
        "cost": meta["cost"], "fling": meta["fling"],
        "gen": gens[0] if gens else None,
    }

# 招式机编号：machines.csv 给出 (版本组, 招式, 道具) 三元组，用道具 identifier 反推 TM/HM 编号
machines = defaultdict(dict)
for r in rows("machines"):
    vg = num(r["version_group_id"])
    mid = num(r["move_id"])
    iid = num(r["item_id"])
    ikey = item_meta.get(iid, {}).get("key", "")
    if not ikey:
        continue
    up = ikey.upper()
    if up.startswith("TM") or up.startswith("HM"):
        machines[vg][mid] = up

# ---------------------------------------------------------------- 招式
print("读取招式 ...")
move_names = defaultdict(dict)
for r in rows("move_names"):
    lid = num(r["local_language_id"])
    key = dict(LANGS).get(lid, "ja" if lid == L_JA_KANA else None)
    if key:
        move_names[num(r["move_id"])][key] = clean(r["name"])

# 同一招式不同版本组描述不同，优先取 zh 最新，其他语言取最新
move_desc = defaultdict(dict)
for r in rows("move_flavor_text"):
    mid = num(r["move_id"])
    lid = num(r["language_id"])
    key = dict(LANGS).get(lid)
    if not key:
        continue
    txt = clean(r["flavor_text"])
    if txt:
        move_desc[mid][key] = txt

moves = {}
for r in rows("moves"):
    mid = num(r["id"])
    moves[mid] = {
        "id": mid,
        "key": r["identifier"],
        "name": move_names.get(mid, {}),
        "type": num(r["type_id"]),
        "power": num(r["power"]),
        "pp": num(r["pp"]),
        "acc": num(r["accuracy"]),
        "pri": num(r["priority"], 0),
        "cls": damage_ident.get(num(r["damage_class_id"])),
        "gen": num(r["generation_id"]),
        "desc": move_desc.get(mid, {}),
    }

# ---------------------------------------------------------------- 学招表
print("读取学招表 ...")
learn = defaultdict(lambda: defaultdict(lambda: defaultdict(list)))
for r in rows("pokemon_moves"):
    pid = num(r["pokemon_id"])
    sp = poke_species.get(pid)
    if not sp or not sp["default"]:
        continue
    vg = num(r["version_group_id"])
    method = method_ident.get(num(r["pokemon_move_method_id"]))
    if not method:
        continue
    lvl = num(r["level"], 0)
    learn[sp["sid"]][vg][method].append([lvl, num(r["move_id"])])

# ---------------------------------------------------------------- 进化
print("读取进化 ...")
evo_rules = defaultdict(list)
for r in rows("pokemon_evolution"):
    cond = {
        "trigger": trigger_ident.get(num(r["evolution_trigger_id"])),
        "minLevel": num(r["minimum_level"]),
        "item": num(r["trigger_item_id"]),
        "held": num(r["held_item_id"]),
        "loc": num(r["location_id"]),
        "move": num(r["known_move_id"]),
        "moveType": num(r["known_move_type_id"]),
        "happy": num(r["minimum_happiness"]),
        "beauty": num(r["minimum_beauty"]),
        "affection": num(r["minimum_affection"]),
        "time": r["time_of_day"] or None,
        "gender": num(r["gender_id"]),
        "phys": num(r["relative_physical_stats"]),
        "partySp": num(r["party_species_id"]),
        "partyType": num(r["party_type_id"]),
        "tradeSp": num(r["trade_species_id"]),
        "rain": r["needs_overworld_rain"] == "1",
        "upsideDown": r["turn_upside_down"] == "1",
        "steps": num(r["minimum_steps"]),
        "damage": num(r["minimum_damage_taken"]),
        "region": num(r["region_id"]),
        "form": num(r["required_pokemon_form_id"]),
        "usedMove": num(r["used_move_id"]),
        "moveCount": num(r["minimum_move_count"]),
        "chance": num(r["percentage_chance"]),
    }
    cond = {k: v for k, v in cond.items() if v not in (None, False, "")}
    vg = num(r["version_group_id"])
    evo_rules[(num(r["evolved_species_id"]), vg)].append(cond)

# 合并同一结果物种在不同版本组的条件：以无条件版本组为主
evo_by_species = defaultdict(list)
for (sid, vg), conds in evo_rules.items():
    evo_by_species[sid].append({"vg": vg, "conds": conds})

# ---------------------------------------------------------------- 遭遇
print("读取遭遇 ...")
area_loc = {}
for r in rows("location_areas"):
    area_loc[num(r["id"])] = num(r["location_id"])

loc_names = defaultdict(dict)
for r in rows("location_names"):
    lid = num(r["local_language_id"])
    key = dict(LANGS).get(lid, "ja" if lid == L_JA_KANA else None)
    if key:
        loc_names[num(r["location_id"])][key] = clean(r["name"])

loc_region = {num(r["id"]): num(r["region_id"]) for r in rows("locations")}
loc_key = {num(r["id"]): r["identifier"] for r in rows("locations")}

# 用本地补全表填充缺失的中文 / 日文名
for lid, key in loc_key.items():
    override = LOC_ZH.get(key)
    if not override:
        continue
    zh, ja = override if isinstance(override, tuple) else (override, None)
    if zh:
        loc_names[lid]["zh"] = zh
    if ja and "ja" not in loc_names[lid]:
        loc_names[lid]["ja"] = ja

enc_method_ident = {num(r["id"]): r["identifier"] for r in rows("encounter_methods")}

slot_info = {}
for r in rows("encounter_slots"):
    sid = num(r["id"])
    slot_info[sid] = {
        "vg": num(r["version_group_id"]),
        "method": enc_method_ident.get(num(r["encounter_method_id"])),
        "rarity": num(r["rarity"], 0),
    }

encounters = defaultdict(lambda: defaultdict(list))
for r in rows("encounters"):
    pid = num(r["pokemon_id"])
    sp = poke_species.get(pid)
    if not sp:
        continue
    slot = slot_info.get(num(r["encounter_slot_id"]))
    if not slot:
        continue
    loc = area_loc.get(num(r["location_area_id"]))
    rec = {
        "v": num(r["version_id"]),
        "vg": slot["vg"],
        "loc": loc,
        "m": slot["method"],
        "min": num(r["min_level"]),
        "max": num(r["max_level"]),
        "r": slot["rarity"],
    }
    key = json.dumps(rec, sort_keys=True)
    bucket = encounters[sp["sid"]][slot["vg"]]
    if key not in {json.dumps(x, sort_keys=True) for x in bucket}:
        bucket.append(rec)

# ---------------------------------------------------------------- 输出
print("写出文件 ...")
os.makedirs(os.path.join(OUT, "pokemon"), exist_ok=True)

STAT_ORDER = [1, 2, 3, 4, 5, 6]

# meta.json
GAMES = [
    (1, "red-blue", {"zh": "红/蓝", "ja": "赤・青", "en": "Red/Blue"}, ["red-blue"]),
    (1, "yellow", {"zh": "皮卡丘", "ja": "ピカチュウ", "en": "Yellow"}, ["yellow"]),
    (2, "gold-silver", {"zh": "金/银", "ja": "金・銀", "en": "Gold/Silver"}, ["gold-silver"]),
    (2, "crystal", {"zh": "水晶", "ja": "クリスタル", "en": "Crystal"}, ["crystal"]),
    (3, "ruby-sapphire", {"zh": "红宝石/蓝宝石", "ja": "ルビー・サファイア", "en": "Ruby/Sapphire"}, ["ruby-sapphire"]),
    (3, "emerald", {"zh": "绿宝石", "ja": "エメラルド", "en": "Emerald"}, ["emerald"]),
    (3, "firered-leafgreen", {"zh": "火红/叶绿", "ja": "ファイアレッド・リーフグリーン", "en": "FireRed/LeafGreen"}, ["firered-leafgreen"]),
    (4, "diamond-pearl", {"zh": "钻石/珍珠", "ja": "ダイヤモンド・パール", "en": "Diamond/Pearl"}, ["diamond-pearl"]),
    (4, "platinum", {"zh": "白金", "ja": "プラチナ", "en": "Platinum"}, ["platinum"]),
    (4, "heartgold-soulsilver", {"zh": "心金/魂银", "ja": "ハートゴールド・ソウルシルバー", "en": "HeartGold/SoulSilver"}, ["heartgold-soulsilver"]),
    (5, "black-white", {"zh": "黑/白", "ja": "ブラック・ホワイト", "en": "Black/White"}, ["black-white"]),
    (5, "black-2-white-2", {"zh": "黑2/白2", "ja": "ブラック2・ホワイト2", "en": "Black 2/White 2"}, ["black-2-white-2"]),
    (6, "x-y", {"zh": "X/Y", "ja": "X・Y", "en": "X/Y"}, ["x-y"]),
    (6, "omega-ruby-alpha-sapphire", {"zh": "Ω红宝石/α蓝宝石", "ja": "オメガルビー・アルファサファイア", "en": "Omega Ruby/Alpha Sapphire"}, ["omega-ruby-alpha-sapphire"]),
    (7, "sun-moon", {"zh": "太阳/月亮", "ja": "サン・ムーン", "en": "Sun/Moon"}, ["sun-moon"]),
    (7, "ultra-sun-ultra-moon", {"zh": "究极之日/究极之月", "ja": "ウルトラサン・ウルトラムーン", "en": "Ultra Sun/Ultra Moon"}, ["ultra-sun-ultra-moon"]),
    (7, "lets-go-pikachu-lets-go-eevee", {"zh": "Let's Go 皮卡丘/伊布", "ja": "Let's Go! ピカチュウ・イーブイ", "en": "Let's Go Pikachu/Eevee"}, ["lets-go-pikachu-lets-go-eevee"]),
    (8, "sword-shield", {"zh": "剑/盾", "ja": "ソード・シールド", "en": "Sword/Shield"}, ["sword-shield", "the-isle-of-armor", "the-crown-tundra"]),
    (8, "brilliant-diamond-shining-pearl", {"zh": "晶灿钻石/明亮珍珠", "ja": "ブリリアントダイヤモンド・シャイニングパール", "en": "Brilliant Diamond/Shining Pearl"}, ["brilliant-diamond-shining-pearl"]),
    (8, "legends-arceus", {"zh": "传说 阿尔宙斯", "ja": "LEGENDS アルセウス", "en": "Legends: Arceus"}, ["legends-arceus"]),
    (9, "scarlet-violet", {"zh": "朱/紫", "ja": "スカーレット・バイオレット", "en": "Scarlet/Violet"}, ["scarlet-violet", "the-teal-mask", "the-indigo-disk"]),
    (9, "legends-za", {"zh": "传说 Z-A", "ja": "LEGENDS Z-A", "en": "Legends: Z-A"}, ["legends-za"]),
]

vg_index = {v["key"]: vid for vid, v in version_group.items()}
games = []
for gen, key, name, vgkeys in GAMES:
    vgids = [vg_index[k] for k in vgkeys if k in vg_index]
    all_versions = []
    dexes = []
    for vgid in vgids:
        all_versions.extend(versions.get(vgid, []))
        for d in vg_pokedex.get(vgid, []):
            if d not in dexes:
                dexes.append(d)
    games.append({
        "key": key, "gen": gen, "name": name,
        "vg": vgids, "versions": all_versions, "dexes": dexes,
    })

generations = []
for gid in range(1, 10):
    generations.append({
        "id": gid,
        "name": pack(gen_names.get(gid, {})),
        "games": [g["key"] for g in games if g["gen"] == gid],
    })

meta = {
    "langs": ["zh", "ja", "en"],
    "generations": generations,
    "games": games,
    "types": {tid: pack(names) for tid, names in sorted(type_names.items())},
    "efficacy": efficacy,
    "stats": {sid: pack(names) for sid, names in sorted(stat_names.items())},
    "statOrder": STAT_ORDER,
    "regions": {rid: pack(names) for rid, names in sorted(region_names.items())},
    "dexes": {pid: pack(names) for pid, names in sorted(pokedex_names.items())},
    "dexKeys": pokedex_key,
}
with open(os.path.join(OUT, "meta.json"), "w", encoding="utf-8") as f:
    json.dump(meta, f, ensure_ascii=False, separators=(",", ":"))
print("  meta.json")

# locations.json
locations = {}
for lid, names in loc_names.items():
    locations[lid] = {"id": lid, "name": names, "key": loc_key.get(lid),
                      "region": loc_region.get(lid)}
with open(os.path.join(OUT, "locations.json"), "w", encoding="utf-8") as f:
    json.dump(locations, f, ensure_ascii=False, separators=(",", ":"))

# index.json
print("  index.json")
index = []
for sid, sp in sorted(species.items()):
    pid = None
    for p, info in poke_species.items():
        if info["sid"] == sid and info["default"]:
            pid = p
            break
    types = [poke_types[pid][s] for s in sorted(poke_types.get(pid, {}))] if pid else []
    index.append({
        "id": sid,
        "gen": sp["gen"],
        "name": sp_names.get(sid, {}),
        "genus": sp_genus.get(sid, {}),
        "types": types,
        "dex": dex_numbers.get(sid, {}),
        "lg": sp["legendary"],
        "my": sp["mythical"],
    })
with open(os.path.join(OUT, "index.json"), "w", encoding="utf-8") as f:
    json.dump(index, f, ensure_ascii=False, separators=(",", ":"))
print("    %d species" % len(index))

# 每只宝可梦详情
print("  pokemon/*.json")
forms_by_species = defaultdict(list)
for pid, info in poke_species.items():
    if not info["default"]:
        forms_by_species[info["sid"]].append(pid)

# 进化链成员
chain_members = defaultdict(list)
for sid, sp in species.items():
    chain_members[sp["chain"]].append(sid)

written = 0
for sid, sp in sorted(species.items()):
    pid = None
    for p, info in poke_species.items():
        if info["sid"] == sid and info["default"]:
            pid = p
            break
    if pid is None:
        continue

    stats = {sid_: poke_stats[pid].get(sid_) for sid_ in STAT_ORDER}
    abil = []
    for slot, aid, hidden in sorted(poke_abilities.get(pid, [])):
        abil.append({"id": aid, "hidden": hidden, "slot": slot,
                     "name": abilities.get(aid, {}).get("name", {}),
                     "desc": abilities.get(aid, {}).get("desc", {})})

    # 进化链树
    members = chain_members.get(sp["chain"], [])
    nodes = []
    for m in sorted(members):
        nodes.append({
            "id": m,
            "from": species[m]["from"],
            "name": sp_names.get(m, {}),
            "conds": [c for r in evo_by_species.get(m, []) for c in r["conds"]],
        })

    detail = {
        "id": sid,
        "key": sp["key"],
        "gen": sp["gen"],
        "name": sp_names.get(sid, {}),
        "genus": sp_genus.get(sid, {}),
        "flavor": sp_flavor.get(sid, {}),
        "types": [poke_types[pid][s] for s in sorted(poke_types.get(pid, {}))],
        "stats": stats,
        "height": poke_species[pid]["h"],
        "weight": poke_species[pid]["w"],
        "abilities": abil,
        "capture": sp["capture"],
        "hatch": sp["hatch"],
        "genderRate": sp["genderRate"],
        "legendary": sp["legendary"],
        "mythical": sp["mythical"],
        "baby": sp["baby"],
        "dex": dex_numbers.get(sid, {}),
        "evolution": nodes,
        "learn": {str(vg): {m: sorted(v, key=lambda x: (x[0], x[1]))
                            for m, v in methods.items()}
                  for vg, methods in learn.get(sid, {}).items()},
        "encounters": {str(vg): recs for vg, recs in encounters.get(sid, {}).items()},
        "forms": [{"id": f, "key": poke_species[f]["key"],
                   "types": [poke_types[f][s] for s in sorted(poke_types.get(f, {}))]}
                  for f in forms_by_species.get(sid, [])],
    }
    with open(os.path.join(OUT, "pokemon", "%d.json" % sid), "w", encoding="utf-8") as f:
        json.dump(detail, f, ensure_ascii=False, separators=(",", ":"))
    written += 1
print("    %d files" % written)

with open(os.path.join(OUT, "machines.json"), "w", encoding="utf-8") as f:
    json.dump({str(k): v for k, v in machines.items()}, f, ensure_ascii=False, separators=(",", ":"))
print("  machines.json  %d version groups" % len(machines))

# 招式 / 道具 / 特性
for fname, data in (("moves.json", moves), ("items.json", items), ("abilities.json", abilities)):
    with open(os.path.join(OUT, fname), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print("  %s  %d" % (fname, len(data)))

print("完成")
