#!/usr/bin/env python3
"""下载 PokéAPI 官方数据仓库的 CSV 表到本地 raw/ 目录。"""
import os
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

MIRRORS = [
    "https://gcore.jsdelivr.net/gh/PokeAPI/pokeapi@master/data/v2/csv/",
    "https://cdn.jsdelivr.net/gh/PokeAPI/pokeapi@master/data/v2/csv/",
    "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/",
]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")

TABLES = [
    # 基础字典
    "languages", "language_names",
    "generations", "generation_names",
    "versions", "version_names", "version_groups", "version_group_regions",
    "regions", "region_names",
    "pokedexes", "pokedex_prose", "pokedex_version_groups",
    "stats", "stat_names",
    "types", "type_names", "type_efficacy",
    "egg_groups", "pokemon_egg_groups",
    "growth_rates", "growth_rate_prose",
    # 宝可梦
    "pokemon_species", "pokemon_species_names", "pokemon_species_flavor_text",
    "pokemon", "pokemon_types", "pokemon_stats", "pokemon_abilities",
    "pokemon_forms", "pokemon_form_names", "pokemon_form_generations",
    "pokemon_dex_numbers",
    # 特性
    "abilities", "ability_names", "ability_flavor_text",
    # 招式
    "moves", "move_names", "move_flavor_text", "move_damage_classes",
    "move_meta", "move_effects", "move_effect_prose", "move_targets",
    "pokemon_moves", "pokemon_move_methods", "pokemon_move_method_prose",
    "version_group_pokemon_move_methods",
    # 道具
    "items", "item_names", "item_flavor_text", "item_game_indices",
    "item_categories", "item_category_prose", "item_pockets", "item_pocket_names",
    "item_prose",
    # 进化
    "pokemon_evolution", "evolution_chains", "evolution_triggers",
    "evolution_trigger_prose",
    # 地点与遭遇
    "locations", "location_names", "location_areas", "location_area_prose",
    "encounters", "encounter_slots", "encounter_methods", "encounter_method_prose",
    "location_area_encounter_rates",
]


def fetch(table):
    dest = os.path.join(RAW, table + ".csv")
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return table, "cached", os.path.getsize(dest)
    last_err = "?"
    for attempt in range(4):
        base = MIRRORS[attempt % len(MIRRORS)]
        url = base + table + ".csv"
        req = urllib.request.Request(
            url, headers={"User-Agent": "pokemon-dex-build/1.0", "Connection": "close"}
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
            if not data:
                raise ValueError("empty body")
            tmp = dest + ".part"
            with open(tmp, "wb") as f:
                f.write(data)
            os.replace(tmp, dest)
            return table, "ok:" + base.split("/")[2], len(data)
        except Exception as e:  # noqa: BLE001
            last_err = str(e)[:70]
            time.sleep(1.5 * (attempt + 1))
    return table, "fail: " + last_err, 0


def main():
    os.makedirs(RAW, exist_ok=True)
    fails = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for table, status, size in pool.map(fetch, TABLES):
            if status.startswith("fail"):
                fails.append((table, status))
                print("FAIL %-40s %s" % (table, status))
            else:
                print("ok   %-40s %8.1f KB  %s" % (table, size / 1024, status))
    print("\n%d tables, %d failed" % (len(TABLES), len(fails)))
    if fails:
        sys.exit(1)


if __name__ == "__main__":
    main()
