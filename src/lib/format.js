/** 属性配色（大致对齐官方视觉） */
export const TYPE_COLORS = {
  1: '#9a9a78', 2: '#c03028', 3: '#8f8ce8', 4: '#a040a0', 5: '#d1a94e',
  6: '#b8a038', 7: '#94a81a', 8: '#6f5b95', 9: '#9fa0b8', 10: '#e8672b',
  11: '#5a84e0', 12: '#68b344', 13: '#e0b81a', 14: '#e05a84', 15: '#7fc9c6',
  16: '#6a3ad6', 17: '#6b5246', 18: '#d173a4',
}

export const LANGS = ['zh', 'ja', 'en']
export const LANG_LABEL = { zh: '中', ja: '日', en: '英' }
export const LANG_FULL = { zh: '中文', ja: '日本語', en: 'English' }

/* 主语言：由设置里的语言开关决定（store.jsx 在渲染前调用 setPrimaryLang）。
   pick / triName / altNames 都读它，所以全站名称、属性、地点等的先后顺序会一起变。 */
let PRIMARY = 'zh'

export const setPrimaryLang = (l) => {
  PRIMARY = LANGS.includes(l) ? l : 'zh'
}
export const primaryLang = () => PRIMARY

/** 显示顺序：主语言在最前，其余按 中→日→英 排 */
export const langOrder = () => [PRIMARY, ...LANGS.filter((l) => l !== PRIMARY)]

export const pick = (obj, lang) => {
  const l = lang || PRIMARY
  return (obj && (obj[l] || obj.zh || obj.ja || obj.en)) || ''
}

/** 三语行（含主语言） */
export const triName = (obj) => langOrder().map((l) => pick(obj, l))

/** 小字对照行：只给除主语言外的另外两种，避免主名重复出现 */
export const altNames = (obj) =>
  langOrder()
    .slice(1)
    .map((l) => pick(obj, l))
    .filter(Boolean)

export const padNo = (n) => (n == null ? '—' : String(n).padStart(3, '0'))

/** 等级 / 招式方法的中英日标签 */
export const METHOD_LABEL = {
  'level-up': { zh: '升级学会', ja: 'レベルアップ', en: 'Level up' },
  egg: { zh: '遗传（蛋招式）', ja: 'タマゴわざ', en: 'Egg move' },
  tutor: { zh: '教学', ja: '教えわざ', en: 'Move tutor' },
  machine: { zh: '招式机 / 秘传机', ja: 'わざマシン', en: 'TM / HM' },
  'light-ball-egg': { zh: '皮卡丘（电气球）', ja: 'ピカチュウ（でんきだま）', en: 'Light Ball egg' },
  'colosseum-purification': { zh: '净化', ja: 'リライブ', en: 'Purification' },
  'xd-shadow': { zh: '黑暗招式', ja: 'ダークわざ', en: 'Shadow move' },
  'xd-purification': { zh: '净化', ja: 'リライブ', en: 'Purification' },
  'form-change': { zh: '形态变化', ja: 'フォルムチェンジ', en: 'Form change' },
  'stadium-surfing-pikachu': { zh: '冲浪皮卡丘', ja: 'なみのりピカチュウ', en: 'Surfing Pikachu' },
  train: { zh: '训练', ja: 'とくべつトレーニング', en: 'Training' },
  reminder: { zh: '招式回忆', ja: 'わざおもいだし', en: 'Move reminder' },
  'zygarde-cube': { zh: '基格尔德立方', ja: 'ジガルデキューブ', en: 'Zygarde Cube' },
}

export const METHOD_ORDER = ['level-up', 'machine', 'tutor', 'egg', 'reminder', 'form-change', 'train']

export const ENC_METHOD_LABEL = {
  walk: { zh: '草丛 / 洞窟中行走', ja: '草むら・洞窟', en: 'Walking' },
  surf: { zh: '水上冲浪', ja: 'なみのり', en: 'Surfing' },
  'old-rod': { zh: '旧钓竿钓鱼', ja: 'ボロのつりざお', en: 'Old Rod' },
  'good-rod': { zh: '好钓竿钓鱼', ja: 'いいつりざお', en: 'Good Rod' },
  'super-rod': { zh: '厉害钓竿钓鱼', ja: 'すごいつりざお', en: 'Super Rod' },
  'rock-smash': { zh: '碎岩', ja: 'いわくだき', en: 'Rock Smash' },
  headbutt: { zh: '头锤（撞树）', ja: 'ずつき', en: 'Headbutt' },
  'dark-grass': { zh: '深色草丛', ja: '黒い草むら', en: 'Dark grass' },
  'grass-spots': { zh: '草丛摇动', ja: '草むらの揺れ', en: 'Rustling grass' },
  'cave-spots': { zh: '洞窟尘土', ja: '洞窟の砂煙', en: 'Dust cloud' },
  'bridge-spots': { zh: '桥影', ja: '橋の影', en: 'Bridge shadow' },
  'fishing-rod': { zh: '钓鱼', ja: 'つり', en: 'Fishing' },
  'gift-egg': { zh: '赠送的蛋', ja: 'もらったタマゴ', en: 'Gift egg' },
  'only-one': { zh: '仅此一只', ja: '１匹のみ', en: 'Only one' },
  'gift': { zh: 'NPC 赠送', ja: 'もらう', en: 'Gift' },
  'interact': { zh: '场景互动', ja: '調べる', en: 'Interact' },
  'sos-encounter': { zh: '帮手呼唤', ja: 'ＳＯＳ', en: 'SOS battle' },
  'pokeradar': { zh: '宝可追踪', ja: 'ポケトレ', en: 'Poké Radar' },
  'devon-scope': { zh: '得文检测器', ja: 'デボンスコープ', en: 'Devon Scope' },
  'gift-egg': { zh: '赠送的蛋', ja: 'もらったタマゴ', en: 'Gift egg' },
  'roaming': { zh: '游走', ja: '徘徊', en: 'Roaming' },
  'safari-zone': { zh: '狩猎地带', ja: 'サファリゾーン', en: 'Safari Zone' },
  'super-rod': { zh: '厉害钓竿', ja: 'すごいつりざお', en: 'Super Rod' },
}

const GENDER = { 1: { zh: '雌性', ja: 'メス', en: 'Female' }, 2: { zh: '雄性', ja: 'オス', en: 'Male' } }
const TIME = {
  day: { zh: '白天', ja: '昼', en: 'day' },
  night: { zh: '夜晚', ja: '夜', en: 'night' },
  dusk: { zh: '黄昏', ja: '夕方', en: 'dusk' },
}

const TRIGGER = {
  'level-up': { zh: '提升等级', ja: 'レベルアップ', en: 'Level up' },
  trade: { zh: '通信交换', ja: '通信交換', en: 'Trade' },
  'use-item': { zh: '使用道具', ja: 'どうぐを使う', en: 'Use item' },
  shed: { zh: '蜕皮', ja: 'だっぴ', en: 'Shed' },
  spin: { zh: '原地旋转', ja: 'その場で回転', en: 'Spin around' },
  'tower-of-darkness': { zh: '在恶之塔修行', ja: '悪の塔', en: 'Tower of Darkness' },
  'tower-of-waters': { zh: '在水之塔修行', ja: '水の塔', en: 'Tower of Waters' },
  'three-critical-hits': { zh: '一场战斗中命中要害 3 次', ja: '急所に3回当てる', en: '3 critical hits in one battle' },
  'take-damage': { zh: '累计承受伤害后前往指定地点', ja: 'ダメージを受けて指定地点へ', en: 'Take damage, then travel' },
  'in-battle-level-up': { zh: '对战中升级', ja: '戦闘中にレベルアップ', en: 'Level up in battle' },
  'agile-style-move': { zh: '使用迅疾招式', ja: '早業わざ', en: 'Agile style move' },
  'strong-style-move': { zh: '使用刚猛招式', ja: '力業わざ', en: 'Strong style move' },
  'recoil-damage': { zh: '累计承受反作用力伤害', ja: '反動ダメージの累計', en: 'Recoil damage' },
  'use-move': { zh: '使用指定招式', ja: '特定のわざを使う', en: 'Use move' },
  'three-defeated-bisharp': { zh: '击败 3 只劈斩司令', ja: 'キリキザン3体撃破', en: 'Defeat 3 Bisharp' },
  'gimmighoul-coins': { zh: '收集索财灵的硬币', ja: 'コレクレーのコイン', en: 'Gimmighoul Coins' },
  'meltan-candies': { zh: '收集美录坦糖果', ja: 'メルタンのアメ', en: 'Meltan Candy' },
  unclassified: { zh: '特殊条件', ja: '特殊条件', en: 'Special' },
}

/**
 * 生成进化条件的三语文案。
 * @param {object} ctx {items, moves, locations, species}
 */
export function makeEvoText(ctx) {
  const itemName = (id) => ctx.items?.[id]?.name
  const moveName = (id) => ctx.moves?.[id]?.name
  const locName = (id) => ctx.locations?.[id]?.name
  const spName = (id) => ctx.species?.[id]?.name

  return function evoText(cond, lang) {
    const parts = []
    const add = (o) => o && o[lang] && parts.push(o[lang])
    const trig = cond.trigger || 'level-up'

    if (trig === 'use-item' && cond.item) {
      add({ zh: `使用「${pick(itemName(cond.item), lang)}」`, ja: `「${pick(itemName(cond.item), 'ja')}」を使う`, en: `Use ${pick(itemName(cond.item), 'en')}` })
    } else if (trig === 'trade') {
      if (cond.tradeSp) {
        add({ zh: `与「${pick(spName(cond.tradeSp), lang)}」通信交换`, ja: `「${pick(spName(cond.tradeSp), 'ja')}」と通信交換`, en: `Trade with ${pick(spName(cond.tradeSp), 'en')}` })
      } else {
        add(TRIGGER.trade)
      }
      if (cond.held) {
        add({ zh: `携带「${pick(itemName(cond.held), lang)}」`, ja: `「${pick(itemName(cond.held), 'ja')}」を持たせる`, en: `holding ${pick(itemName(cond.held), 'en')}` })
      }
    } else {
      if (!(trig === 'level-up' && cond.minLevel)) add(TRIGGER[trig] || TRIGGER.unclassified)
      if (cond.minLevel) {
        add({ zh: `等级 ${cond.minLevel}`, ja: `レベル${cond.minLevel}`, en: `Lv. ${cond.minLevel}` })
      }
      if (cond.happy) {
        add({ zh: `亲密度 ${cond.happy}`, ja: `なつき度${cond.happy}`, en: `Friendship ${cond.happy}` })
      }
      if (cond.beauty) {
        add({ zh: `美丽度 ${cond.beauty}`, ja: `うつくしさ${cond.beauty}`, en: `Beauty ${cond.beauty}` })
      }
      if (cond.affection) {
        add({ zh: `友好度 ${cond.affection}`, ja: `なかよし度${cond.affection}`, en: `Affection ${cond.affection}` })
      }
      if (cond.held) {
        add({ zh: `携带「${pick(itemName(cond.held), lang)}」`, ja: `「${pick(itemName(cond.held), 'ja')}」所持`, en: `holding ${pick(itemName(cond.held), 'en')}` })
      }
      if (cond.move) {
        add({ zh: `已学会「${pick(moveName(cond.move), lang)}」`, ja: `「${pick(moveName(cond.move), 'ja')}」を覚える`, en: `knowing ${pick(moveName(cond.move), 'en')}` })
      }
      if (cond.usedMove) {
        add({ zh: `使用「${pick(moveName(cond.usedMove), lang)}」${cond.moveCount || ''} 次`, ja: `「${pick(moveName(cond.usedMove), 'ja')}」を${cond.moveCount || ''}回`, en: `use ${pick(moveName(cond.usedMove), 'en')}` })
      }
      if (cond.moveType) {
        add({ zh: `学会${pick(ctx.meta?.types?.[cond.moveType], lang)}属性招式`, ja: `${pick(ctx.meta?.types?.[cond.moveType], 'ja')}タイプのわざ`, en: `${pick(ctx.meta?.types?.[cond.moveType], 'en')}-type move` })
      }
      if (cond.loc) {
        add({ zh: `在${pick(locName(cond.loc), lang) || '特定地点'}`, ja: `${pick(locName(cond.loc), 'ja') || '特定の場所'}`, en: `at ${pick(locName(cond.loc), 'en') || 'a special place'}` })
      }
      if (cond.time) add(TIME[cond.time])
      if (cond.gender) add(GENDER[cond.gender])
      if (cond.phys != null) {
        add({
          zh: cond.phys > 0 ? '攻击 > 防御' : cond.phys < 0 ? '攻击 < 防御' : '攻击 = 防御',
          ja: cond.phys > 0 ? 'こうげき > ぼうぎょ' : cond.phys < 0 ? 'こうげき < ぼうぎょ' : 'こうげき = ぼうぎょ',
          en: cond.phys > 0 ? 'Atk > Def' : cond.phys < 0 ? 'Atk < Def' : 'Atk = Def',
        })
      }
      if (cond.partySp) {
        add({ zh: `队伍中有「${pick(spName(cond.partySp), lang)}」`, ja: `「${pick(spName(cond.partySp), 'ja')}」が仲間`, en: `${pick(spName(cond.partySp), 'en')} in party` })
      }
      if (cond.partyType) {
        add({ zh: `队伍中有${pick(ctx.meta?.types?.[cond.partyType], lang)}属性`, ja: `${pick(ctx.meta?.types?.[cond.partyType], 'ja')}タイプが仲間`, en: `${pick(ctx.meta?.types?.[cond.partyType], 'en')}-type in party` })
      }
      if (cond.steps) add({ zh: `步行 ${cond.steps} 步`, ja: `${cond.steps}歩あるく`, en: `walk ${cond.steps} steps` })
      if (cond.damage) add({ zh: `累计承受 ${cond.damage} 伤害`, ja: `${cond.damage}ダメージ`, en: `${cond.damage} damage` })
      if (cond.region) add({ zh: '在特定地区', ja: '特定の地方', en: 'in a specific region' })
      if (cond.rain) add({ zh: '下雨时', ja: '雨のとき', en: 'while raining' })
      if (cond.upsideDown) add({ zh: '主机倒置时', ja: '本体を逆さまに', en: 'console upside down' })
    }
    return parts.join(lang === 'en' ? ', ' : '、')
  }
}

/** 合并多个版本组的学招表 */
export function mergeLearn(detail, vgs) {
  const out = {}
  if (!detail) return out
  for (const vg of vgs) {
    const set = detail.learn?.[String(vg)]
    if (!set) continue
    for (const [method, list] of Object.entries(set)) {
      out[method] = out[method] || new Map()
      for (const [lv, mid] of list) {
        const prev = out[method].get(mid)
        if (prev == null) {
          out[method].set(mid, lv)
        } else if (prev === 1 && lv > 1) {
          // 进化形态的「Lv.1 遗留招式」与真实习得等级并存时，保留后者
          out[method].set(mid, lv)
        } else if (lv > 0 && prev !== 1 && (prev === 0 || lv < prev)) {
          out[method].set(mid, lv)
        }
      }
    }
  }
  return Object.fromEntries(
    Object.entries(out).map(([m, map]) => [
      m,
      [...map.entries()]
        .map(([mid, lv]) => ({ mid, lv }))
        .sort((a, b) => (a.lv || 999) - (b.lv || 999) || a.mid - b.mid),
    ])
  )
}

/** 该版本组对应的招式机编号表：moveId -> "TM23" */
export function machineMap(machines, vgs) {
  const out = {}
  for (const vg of vgs) Object.assign(out, machines?.[String(vg)] || {})
  return out
}

/** 过滤出当前游戏版本可用的遭遇记录 */
export function filterEncounters(detail, game) {
  if (!detail || !game) return []
  const vids = new Set(game.versions.map((v) => v.id))
  const seen = new Set()
  const rows = []
  for (const recs of Object.values(detail.encounters || {})) {
    for (const r of recs) {
      if (!vids.has(r.v)) continue
      const k = `${r.m}|${r.min}|${r.max}|${r.r}`
      if (seen.has(k)) continue
      seen.add(k)
      rows.push(r)
    }
  }
  return rows
}

export const CLASS_LABEL = {
  physical: { zh: '物理', ja: '物理', en: 'Physical' },
  special: { zh: '特殊', ja: '特殊', en: 'Special' },
  status: { zh: '变化', ja: '変化', en: 'Status' },
}

/** 图鉴（地区图鉴）中文名 */
export const DEX_ZH = {
  national: '全国',
  kanto: '关都',
  'original-johto': '城都',
  'updated-johto': '城都',
  hoenn: '丰缘',
  'updated-hoenn': '丰缘',
  'original-sinnoh': '神奥',
  'extended-sinnoh': '神奥',
  'original-unova': '合众',
  'updated-unova': '合众',
  'kalos-central': '卡洛斯·中央',
  'kalos-coastal': '卡洛斯·海岸',
  'kalos-mountain': '卡洛斯·山岳',
  'original-alola': '阿罗拉',
  'updated-alola': '阿罗拉',
  'letsgo-kanto': '关都（LGPE）',
  galar: '伽勒尔',
  'isle-of-armor': '铠之孤岛',
  'crown-tundra': '冠之雪原',
  hisui: '洗翠',
  paldea: '帕底亚',
  kitakami: '北上乡',
  blueberry: '蓝莓学园',
  'lumiose-city': '密阿雷',
  hyperspace: '异次元',
}

/** 只保留正式 18 属性 */
export const ITEM_CAT_ZH = {
  2: '冒险道具', 3: '精灵球', 4: '回复药', 5: '状态回复', 6: '战斗道具', 7: '携带道具',
  8: '进化道具', 9: '树果', 10: '邮件', 11: '球果', 12: '招式学习器', 13: '训练道具',
  14: '关键道具', 15: '地形道具', 16: '培育道具', 17: '精灵球（特殊）', 18: '道具（收集）',
  19: '野外道具', 20: '博物馆道具', 21: '其他道具', 22: '糖果', 23: '化石', 24: '收藏道具',
  25: '强化道具', 26: '重要道具', 27: '材料', 28: '食材',
}

/* ------------------------------------------------ 日文搜索归一化
   目的：用假名键盘拼词时会有几种「看起来一样但码位不同」的情况，全部抹平后再比较。
   1. 片假名 → 平假名（他可能用片假名搜平假名写的名字）
   2. 小字 → 大字（っゃゅょ 等；键盘上没放小字键，拼「しゃ」会变成「しや」）
   3. 全角数字 → 半角（「１０まんボルト」里的 10）
*/
const SMALL_KANA = {
  ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お',
  っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ゎ: 'わ',
}

export const normJa = (s) =>
  String(s || '')
    .replace(/[\uff10-\uff19]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[ぁぃぅぇぉっゃゅょゎ]/g, (c) => SMALL_KANA[c])

/** 搜索用的统一形态：归一化 + 小写 */
export const normSearch = (s) => normJa(s).toLowerCase()

/** 匹配名称：先精确，再忽略长音符「ー」兜底（打漏或错位时也能命中） */
export const matchName = (name, kw) => {
  const n = normSearch(name)
  if (n.includes(kw)) return true
  const k = kw.replace(/[ー－-]/g, '')
  return k.length > 1 && n.replace(/ー/g, '').includes(k)
}

export const REAL_TYPES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]

/**
 * 旧世代相性差异：PokéAPI 给的是最新（第六世代起）的表，按图鉴版本回退。
 * 结构：[攻击属性][防御属性] = 倍率
 */
const EFF_FIX_1 = {
  // 第一世代：虫→毒 2×、毒→虫 2×、幽灵→超能力 0×、冰→火 1×
  7: { 4: 2 },
  4: { 7: 2 },
  8: { 14: 0 },
  15: { 10: 1 },
}
// 第二~五世代：钢抗幽灵、恶
const EFF_FIX_5 = { 9: { 8: 0.5, 17: 0.5 } }

/**
 * 属性相性：给定防御方属性组合，算出受到各属性攻击时的倍率分组。
 * efficacy[攻击属性][防御属性] = 倍率（1 / 2 / 0.5 / 0）
 * gen 用于套用该世代实际生效的属性表（第一世代无钢/恶，第六世代入妖精）
 */
export function typeMatchups(defTypes, efficacy, gen = 9) {
  const out = { weak4: [], weak2: [], resist2: [], resist4: [], immune: [], normal: [] }
  if (!efficacy || !defTypes?.length) return out

  // 第一世代没有钢（9）/恶（17）/妖精（18）；第六世代前没有妖精
  const types =
    gen <= 1
      ? REAL_TYPES.filter((t) => t !== 9 && t !== 17 && t !== 18)
      : gen < 6
        ? REAL_TYPES.filter((t) => t !== 18)
        : REAL_TYPES
  const fix = gen <= 1 ? { ...EFF_FIX_5, ...EFF_FIX_1 } : gen <= 5 ? EFF_FIX_5 : null
  const factor = (atk, d) => fix?.[atk]?.[d] ?? efficacy[atk]?.[d] ?? 1

  for (const id of types) {
    const atk = String(id)
    const raw = defTypes.reduce((acc, d) => acc * factor(atk, d), 1)
    const f = Math.round(raw * 100) / 100
    if (f === 0) out.immune.push(id)
    else if (f === 0.25) out.resist4.push(id)
    else if (f === 0.5) out.resist2.push(id)
    else if (f === 2) out.weak2.push(id)
    else if (f === 4) out.weak4.push(id)
    else out.normal.push(id)
  }
  return out
}

/** 种族值配色：越低越红，越高越绿 */
export const statColor = (v) => {
  if (v == null) return 'var(--line)'
  if (v < 45) return '#d9534f'
  if (v < 65) return '#e08a3c'
  if (v < 90) return '#c9a227'
  if (v < 115) return '#6aa84f'
  return '#3d8b74'
}
