"""
生成关都（火红／叶绿）游戏地图上的点位坐标。

前端渲染的是 SVG 节点图（不铺底图），但每个点位的地理位置来自游戏内的城镇地图：
手填坐标以 240×160 的原版城镇地图为参照系，先按拟合出的等比缩放映射到
728×545 的标注版，再换算到 960×720 的 SVG 画布，归一化成 0–1 输出。

- TOWNS：城镇图标位置，从原图像素上量出来的
- POI：洞窟／场所，按道路走向估的位置
- ROUTES：没有手填的道路，用相邻节点取中点兜底
"""
import json
import os

W, H = 192, 140  # 手填坐标系（原点 = 原始 240×160 图的 (24,16)）

# 前端 SVG 的坐标系（归一化后乘以这个尺寸得到图面像素）
VW, VH = 960, 720

# 图面避让：少数点位在 960×720 的图面上按像素微调，纯为标签不打架
PX = {
    "indigo-plateau": (150, 198),
    "kanto-victory-road-2": (150, 240),
    "kanto-route-23": (130, 275),
    "kanto-route-22": (172, 298),
    "viridian-forest": (206, 330),
    "pewter-city": (232, 268),
    "ss-anne": (622, 508),
    "pokemon-mansion": (150, 668),
    "cerulean-cave": (555, 168.2),
    "pokemon-tower": (846, 335),
    "lavender-town": (778, 332),
    "kanto-route-10": (770, 288),
    "kanto-route-12": (772, 402),
    "kanto-route-15": (720, 538),
    "digletts-cave": (660, 425),
}

# 240×160 → 728×545 的映射，由 tools/reg_map.mjs 用陆地掩膜拟合（IoU 0.93）
HI_W, HI_H = 728, 545
HI_S = 3.806
HI_DX, HI_DY = -93.5, -63.0


def to_px(x, y):
    """手填坐标系（192×140）→ 960×720 图面像素"""
    return (
        (HI_S * (x + 16) + HI_DX) / HI_W * VW,
        (HI_S * (y + 16) + HI_DY) / HI_H * VH,
    )


# 同一走廊强制共线：正交走线下，x 或 y 差几像素就会让整条路变成一层层台阶。
# 这里的值是手填坐标系下的公共 x / y，优先于 PX 避让。
LANES_X = [
    # 西侧主干：真新镇 → 1 号 → 常磐市 → 2 号 → 常磐森林 → 深灰市（红莲岛、21 号同列）
    (52.0, ["pallet-town", "kanto-route-1", "viridian-city", "kanto-route-2",
            "viridian-forest", "pewter-city", "kanto-sea-route-21", "cinnabar-island"]),
    # 中部主干：华蓝市 → 5 号 → 金黄市 → 6 号 → 枯叶市（圣安奴号停在枯叶市港）
    # 24 号从华蓝市正北出去，所以也挂在这一列
    (132.6, ["cerulean-city", "kanto-route-5", "saffron-city", "kanto-route-6",
             "vermilion-city", "ss-anne", "kanto-route-24"]),
    # 东侧主干：岩山隧道 → 10 号 → 紫苑镇 → 12 → 13 → 14 → 15 → 浅红市
    (162.8, ["rock-tunnel", "kanto-route-10", "lavender-town", "kanto-route-12",
             "kanto-route-13", "kanto-route-14", "kanto-route-15"]),
    # 浅红市 → 19 号海路：从浅红市正南入海
    (117.0, ["fuchsia-city", "kanto-sea-route-19", "kanto-safari-zone"]),
    # 西侧自行车道：16 → 17 → 18 一列，再横到浅红市
    (96.0, ["kanto-route-16", "kanto-route-17", "kanto-route-18"]),
    # 石英高原 → 冠军之路 → 23 号 一列
    (34.5, ["indigo-plateau", "kanto-victory-road-2", "kanto-route-23"]),
]

LANES_Y = [
    # 北部横线：深灰市 → 3 号 → 月见山 → 4 号 → 华蓝市 → 9 号 → 岩山隧道
    (47.2, ["pewter-city", "kanto-route-3", "mt-moon", "kanto-route-4",
            "cerulean-city", "kanto-route-9", "rock-tunnel"]),
    # 玉虹—金黄—紫苑 一带：16 号 → 玉虹市 → 7 号 → 金黄市 → 8 号 → 紫苑镇
    (67.2, ["kanto-route-16", "celadon-city", "kanto-route-7", "saffron-city",
            "kanto-route-8", "lavender-town", "pokemon-tower"]),
    # 枯叶市 → 11 号
    (92.0, ["vermilion-city", "kanto-route-11"]),
    # 浅红市一带：18 号 → 狩猎地带 → 浅红市（15 号从东边平着进来）
    (114.0, ["kanto-route-18", "fuchsia-city", "kanto-route-15"]),
    # 华蓝市东北：24 → 25 平着走
    (34.0, ["kanto-route-24", "kanto-route-25", "cerulean-cave"]),
    # 东北角：10 号 → 发电厂 平着走（发电厂在 10 号东侧，原来是斜的）
    (57.83, ["kanto-route-10", "kanto-power-plant"]),
    # 南部海路：红莲岛 / 双子岛 / 20 号 / 19 号 / 宝可梦屋 同一纬线
    (130.4, ["cinnabar-island", "seafoam-islands", "kanto-sea-route-20",
             "kanto-sea-route-19", "pokemon-mansion"]),
]

TOWNS = {
    "indigo-plateau": (35, 43),
    "pewter-city": (51, 52),
    "viridian-city": (52, 84),
    "pallet-town": (52, 108),
    "cerulean-city": (132, 44),
    "celadon-city": (107, 67),
    "saffron-city": (133, 67),
    "lavender-town": (163, 68),
    "vermilion-city": (132, 92),
    "fuchsia-city": (116, 116),
    "cinnabar-island": (52, 129),
}

POI = {
    "viridian-forest": (51, 62),
    "mt-moon": (94, 45),
    "cerulean-cave": (117.1, 27),
    "rock-tunnel": (163, 50),
    "kanto-power-plant": (178, 43),
    "pokemon-tower": (163, 78),
    "kanto-safari-zone": (104, 102.4),
    "seafoam-islands": (76, 131),
    "pokemon-mansion": (57, 132),
    "kanto-victory-road-2": (35, 48),
    "digletts-cave": (78, 93),
    "kanto-underground-path": (107, 77),
}

# 手填的道路点位（主要是绕路、跨海、回路这些中点算不准的）
ROUTES = {
    "kanto-route-1": (52, 96),
    "kanto-route-2": (52, 74),
    "kanto-route-3": (70, 50),
    "kanto-route-4": (112, 44),
    "kanto-route-5": (132, 56),
    "kanto-route-6": (133, 80),
    "kanto-route-7": (120, 67),
    "kanto-route-8": (148, 67),
    "kanto-route-9": (147, 47),
    "kanto-route-10": (163, 59),
    "kanto-route-11": (146, 92),
    "kanto-route-12": (161, 80),
    "kanto-route-13": (156, 88),
    "kanto-route-14": (160, 100),
    "kanto-route-15": (155, 107),
    "kanto-route-16": (88, 67),
    "kanto-route-17": (76, 95),
    "kanto-route-18": (96, 113),
    "kanto-sea-route-19": (118, 129),
    "kanto-sea-route-20": (96, 131),
    "kanto-sea-route-21": (52, 118),
    "kanto-route-22": (46, 58),
    "kanto-route-23": (34, 49),
    "kanto-route-24": (139, 34),
    "kanto-route-25": (153, 27),
}

# 七之岛：在关都本土南方海域，37 个地点塞不进主图，单独收在右下角一块区域。
# 坐标是 960×720 基准的图面像素，y 超出 720 没关系（画布按 bbox 自己撑开）。
# areas 里的 key 对应 kanto.json 的 areas，点岛后列出来。
ISLANDS = [
    ("island-1", "一之岛", 618, 762,
     ["one-island", "treasure-beach", "kindle-road", "mt-ember"]),
    ("island-2", "二之岛", 704, 740, ["cape-brink"]),
    ("island-3", "三之岛", 790, 728,
     ["three-isle-port", "bond-bridge", "berry-forest"]),
    ("island-4", "四之岛", 640, 834, ["four-island", "icefall-cave"]),
    ("island-5", "五之岛", 740, 812,
     ["five-island", "five-isle-meadow", "water-labyrinth", "resort-gorgeous",
      "lost-cave", "memorial-pillar"]),
    ("island-6", "六之岛", 826, 850,
     ["water-path", "pattern-bush", "green-path", "outcast-island",
      "ruin-valley", "kanto-altering-cave"]),
    ("island-7", "七之岛", 892, 876,
     ["trainer-tower", "canyon-entrance", "sevault-canyon", "tanoby-ruins",
      "monean-chamber", "liptoo-chamber", "weepth-chamber", "dilford-chamber",
      "scufib-chamber", "rixy-chamber", "viapos-chamber"]),
]

# 与前端 EDGES 一致，仅用于兜底补点
EDGES = [
    ("pallet-town", "kanto-route-1"), ("kanto-route-1", "viridian-city"),
    ("viridian-city", "kanto-route-2"), ("kanto-route-2", "viridian-forest"),
    ("viridian-forest", "pewter-city"), ("pewter-city", "kanto-route-3"),
    ("kanto-route-3", "mt-moon"), ("mt-moon", "kanto-route-4"),
    ("kanto-route-4", "cerulean-city"), ("cerulean-city", "kanto-route-9"),
    ("kanto-route-9", "rock-tunnel"), ("rock-tunnel", "kanto-route-10"),
    ("kanto-route-10", "lavender-town"), ("kanto-route-10", "kanto-power-plant"),
    ("lavender-town", "kanto-route-8"), ("kanto-route-8", "saffron-city"),
    ("saffron-city", "kanto-route-6"), ("kanto-route-6", "vermilion-city"),
    ("vermilion-city", "kanto-route-11"), ("kanto-route-11", "kanto-route-12"),
    ("kanto-route-12", "lavender-town"), ("kanto-route-12", "kanto-route-13"),
    ("kanto-route-13", "kanto-route-14"), ("kanto-route-14", "kanto-route-15"),
    ("kanto-route-15", "fuchsia-city"), ("fuchsia-city", "kanto-sea-route-19"),
    ("kanto-sea-route-19", "kanto-sea-route-20"), ("kanto-sea-route-20", "seafoam-islands"),
    ("kanto-sea-route-20", "cinnabar-island"), ("cinnabar-island", "kanto-sea-route-21"),
    ("kanto-sea-route-21", "pallet-town"), ("cerulean-city", "kanto-route-24"),
    ("kanto-route-24", "kanto-route-25"), ("cerulean-city", "cerulean-cave"),
    ("cerulean-city", "kanto-route-5"), ("kanto-route-5", "saffron-city"),
    ("saffron-city", "kanto-route-7"), ("kanto-route-7", "celadon-city"),
    ("celadon-city", "kanto-route-16"), ("kanto-route-16", "kanto-route-17"),
    ("kanto-route-17", "kanto-route-18"), ("kanto-route-18", "fuchsia-city"),
    ("fuchsia-city", "kanto-safari-zone"), ("lavender-town", "pokemon-tower"),
    ("vermilion-city", "ss-anne"), ("cinnabar-island", "pokemon-mansion"),
    ("viridian-city", "kanto-route-22"), ("kanto-route-22", "kanto-route-23"),
    ("kanto-route-23", "kanto-victory-road-2"),
    ("kanto-victory-road-2", "indigo-plateau"),
]

EXTRA = {"ss-anne": (140, 96)}


def build():
    pos = {}
    pos.update(TOWNS)
    pos.update(POI)
    pos.update(EXTRA)
    pos.update(ROUTES)

    # 没手填的道路：取邻居中点（迭代两轮，让链式道路也能补上）
    for _ in range(3):
        for a, b in EDGES:
            for n in (a, b):
                if n in pos or not n.startswith("kanto-"):
                    continue
                other = b if n == a else a
                if other in pos:
                    ox, oy = pos[other]
                    pos[n] = (ox, oy)
    pins = []
    lane_x = {k: to_px(v, 0)[0] for v, keys in LANES_X for k in keys}
    lane_y = {k: to_px(0, v)[1] for v, keys in LANES_Y for k in keys}
    for key, (x, y) in pos.items():
        kind = "city" if key in TOWNS else "cave" if key in POI or key in EXTRA else "route"
        if key in PX:
            X, Y = PX[key]
        else:
            X, Y = to_px(x, y)
        # 走廊优先：把同一条路上的点钉到同一根线上
        X = lane_x.get(key, X)
        Y = lane_y.get(key, Y)
        pins.append(
            {
                "key": key,
                "x": round(X / VW, 4),
                "y": round(Y / VH, 4),
                "kind": kind,
            }
        )
    pins.sort(key=lambda p: (p["y"], p["x"]))
    out = {
        "w": VW,
        "h": VH,
        "pins": pins,
        "edges": [list(e) for e in EDGES],
        "islands": [
            {"key": k, "name": n, "x": x, "y": y, "areas": a} for k, n, x, y, a in ISLANDS
        ],
    }
    dst = os.path.join("public", "data", "routes", "kanto-map.json")
    with open(dst, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    missing = [p["key"] for p in pins if p["key"] not in ROUTES and p["kind"] == "route"]
    print(f"wrote {dst}: {len(pins)} pins; fallback routes: {missing}")


if __name__ == "__main__":
    build()
