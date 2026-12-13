"""
生成关都（火红／叶绿）游戏内城镇地图上的点位。

底图是游戏内的 TOWN MAP（放大到 728×545），坐标直接按底图像素手填。
图上原本就有英文地名，中文只在悬停提示和右侧面板里出现，不往图上叠字。

- 城镇 / 图上已有名字的场所：坐标量自白色建筑与地名标签的位置
- 道路：坐标落在橙色路面上，显示为小圆点 + 路号
- 图上没有名字的场所（华蓝洞窟、发电厂等）：按游戏内相对位置贴近相邻道路，标中文短名
"""
import json
import os

W, H = 728, 545

# (key, x, y, kind, short, side)
# kind: city = 城镇，place = 洞窟／场所，route = 道路
# side: 仅 place 的短名朝哪个方向排，避免压到原图地名
PINS = [
    # ---- 城镇 ----
    ("indigo-plateau", 111, 163, "city", "", ""),
    ("pallet-town", 166, 410, "city", "", ""),
    ("viridian-city", 160, 322, "city", "", ""),
    ("pewter-city", 160, 202, "city", "", ""),
    ("cerulean-city", 471, 148, "city", "", ""),
    ("celadon-city", 379, 258, "city", "", ""),
    ("saffron-city", 467, 260, "city", "", ""),
    ("lavender-town", 598, 262, "city", "", ""),
    ("vermilion-city", 498, 340, "city", "", ""),
    ("fuchsia-city", 398, 442, "city", "", ""),
    ("cinnabar-island", 134, 523, "city", "", ""),

    # ---- 图上自带英文地名的场所 ----
    ("kanto-victory-road-2", 95, 218, "place", "", ""),
    ("mt-moon", 312, 176, "place", "", ""),
    ("rock-tunnel", 594, 166, "place", "", ""),
    ("viridian-forest", 161, 258, "place", "", ""),
    ("seafoam-islands", 270, 508, "place", "", ""),

    # ---- 图上没有名字的场所：标中文短名 ----
    ("cerulean-cave", 505, 124, "place", "华蓝洞窟", "top"),
    ("kanto-power-plant", 548, 222, "place", "发电厂", "left"),
    ("digletts-cave", 522, 328, "place", "地鼠洞", "right"),
    ("kanto-safari-zone", 400, 396, "place", "狩猎地带", "top"),
    ("ss-anne", 492, 372, "place", "圣安奴号", "bottom"),
    ("pokemon-tower", 604, 270, "place", "宝可梦塔", "right"),
    ("pokemon-mansion", 166, 520, "place", "宝可梦屋", "right"),
    ("kanto-underground-path", 430, 300, "place", "地下通道", "top"),

    # ---- 道路 ----
    ("kanto-route-23", 99, 248, "route", "23", ""),
    ("kanto-route-22", 122, 236, "route", "22", ""),
    ("kanto-route-1", 165, 366, "route", "1", ""),
    ("kanto-route-2", 164, 290, "route", "2", ""),
    ("kanto-route-3", 230, 205, "route", "3", ""),
    ("kanto-route-4", 400, 162, "route", "4", ""),
    ("kanto-route-24", 475, 114, "route", "24", ""),
    ("kanto-route-25", 525, 96, "route", "25", ""),
    ("kanto-route-9", 540, 161, "route", "9", ""),
    ("kanto-route-10", 585, 238, "route", "10", ""),
    ("kanto-route-5", 465, 220, "route", "5", ""),
    ("kanto-route-6", 478, 305, "route", "6", ""),
    ("kanto-route-7", 394, 254, "route", "7", ""),
    ("kanto-route-8", 560, 241, "route", "8", ""),
    ("kanto-route-11", 550, 345, "route", "11", ""),
    ("kanto-route-12", 581, 315, "route", "12", ""),
    ("kanto-route-13", 525, 395, "route", "13", ""),
    ("kanto-route-14", 518, 410, "route", "14", ""),
    ("kanto-route-15", 460, 430, "route", "15", ""),
    ("kanto-route-16", 340, 290, "route", "16", ""),
    ("kanto-route-17", 266, 370, "route", "17", ""),
    ("kanto-route-18", 330, 435, "route", "18", ""),
    ("kanto-sea-route-19", 405, 472, "route", "19", ""),
    ("kanto-sea-route-20", 300, 514, "route", "20", ""),
    ("kanto-sea-route-21", 164, 448, "route", "21", ""),
]
# 七之岛：图上不画点，右侧面板按岛分组列出
ISLANDS = [
    ("island-1", "一之岛",
     ["one-island", "treasure-beach", "kindle-road", "mt-ember"]),
    ("island-2", "二之岛", ["cape-brink"]),
    ("island-3", "三之岛",
     ["three-isle-port", "bond-bridge", "berry-forest"]),
    ("island-4", "四之岛", ["four-island", "icefall-cave"]),
    ("island-5", "五之岛",
     ["five-island", "five-isle-meadow", "water-labyrinth", "resort-gorgeous",
      "lost-cave", "memorial-pillar"]),
    ("island-6", "六之岛",
     ["water-path", "pattern-bush", "green-path", "outcast-island",
      "ruin-valley", "kanto-altering-cave"]),
    ("island-7", "七之岛",
     ["trainer-tower", "canyon-entrance", "sevault-canyon", "tanoby-ruins"]),
]

# 七岛遗迹的七个房间收成一个节点，点开在面板里列
SUB_AREAS = {
    "tanoby-ruins": ["monean-chamber", "liptoo-chamber", "weepth-chamber",
                     "dilford-chamber", "scufib-chamber", "rixy-chamber",
                     "viapos-chamber"],
}

HERE = os.path.dirname(os.path.abspath(__file__))
ROUTES = os.path.join(HERE, "..", "public", "data", "routes")


def main():
    areas = json.load(open(os.path.join(ROUTES, "kanto.json")))["areas"]

    pins = []
    for key, x, y, kind, short, side in PINS:
        if key not in areas:
            raise SystemExit("unknown area: " + key)
        pins.append({"key": key, "x": x, "y": y, "kind": kind,
                     "short": short, "side": side})

    islands = [
        {"key": k, "name": n, "areas": [a for a in aa if a in areas]}
        for k, n, aa in ISLANDS
    ]

    out = {
        "img": "maps/kanto-frlg.png",
        "w": W,
        "h": H,
        "pins": pins,
        "islands": islands,
        "subAreas": SUB_AREAS,
    }
    dst = os.path.join(ROUTES, "kanto-map.json")
    with open(dst, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write("\n")

    onmap = {p["key"] for p in pins}
    isle = {a for i in islands for a in i["areas"]}
    rest = sorted(k for k, v in areas.items() if k not in onmap and k not in isle and v.get("enc"))
    print(f"wrote {dst}: {len(pins)} pins, {len(islands)} islands, {len(rest)} off-map")
    for r in rest:
        print("  off:", r, areas[r].get("name", {}).get("zh", ""))


if __name__ == "__main__":
    main()
