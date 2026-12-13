import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { useJSON, spriteUrl } from '../lib/data'
import { pick, altNames, ENC_METHOD_LABEL } from '../lib/format'
import { go } from '../App'

const VW = 960
const VH = 720
/** 画布四周留白：左右要放得下最长的地点名，上下放得下上下方位标签 */
const PAD = { x: 80, top: 36, bottom: 46 }

/** 七之岛区域框：37 个地点塞不进主图，收在右下角单独一块 */
const ARCH = { x: 552, y: 698, w: 388, h: 236 }
const R = { city: 13, cave: 9.6, route: 12 }
const radiusOf = (kind) => (kind === 'city' ? R.city : kind === 'cave' ? R.cave : R.route)

/**
 * 个别边的走线方向：h = 先横后竖，v = 先竖后横。
 * 默认由位移较大的一侧决定，这里只覆盖会压到标签的那几条。
 */
const ROUTE = {
  // 华蓝洞窟靠 24 号左侧：先竖后横，让分支从 24 号那一行平着出来，
  // 否则竖段会插在「4 号 → 华蓝市」的横线中间，看着像洞窟连到了 4 号
  'cerulean-city|cerulean-cave': 'v',
}
const routePref = (a, b) => ROUTE[a + '|' + b] || ROUTE[b + '|' + a]

/** 洞窟／场所的简短标签 */
const CAVE_SHORT = {
  'viridian-forest': '常磐森林',
  'mt-moon': '月见山',
  'cerulean-cave': '华蓝洞窟',
  'rock-tunnel': '岩山隧道',
  'kanto-power-plant': '发电厂',
  'pokemon-tower': '宝可梦塔',
  'kanto-safari-zone': '狩猎地带',
  'seafoam-islands': '双子岛',
  'pokemon-mansion': '宝可梦屋',
  'kanto-victory-road-2': '冠军之路',
  'digletts-cave': '地鼠洞',
  'kanto-underground-path': '地下通道',
  'ss-anne': '圣安奴号',
}

/** 标签方位：只给拥挤处指定，其余默认在节点下方 */
const SIDE = {
  'indigo-plateau': 'top',
  'kanto-victory-road-2': 'left',
  'mt-moon': 'top',
  'kanto-power-plant': 'top',
  'rock-tunnel': 'top',
  'cerulean-cave': 'top',
  'viridian-forest': 'right',
  'lavender-town': 'bottom',
  'pokemon-mansion': 'top',
  'kanto-safari-zone': 'left',
  'kanto-route-24': 'left',
  'kanto-route-25': 'top',
  'pokemon-tower': 'bottom',
  'kanto-route-12': 'right',
  'kanto-route-13': 'right',
  'kanto-route-14': 'right',
  'kanto-route-15': 'right',
  'kanto-route-18': 'left',
  'kanto-route-16': 'top',
  'kanto-route-17': 'left',
  'kanto-route-11': 'top',
  'kanto-route-9': 'top',
  'kanto-route-10': 'right',
  'kanto-route-3': 'top',
  'kanto-route-4': 'top',
  'kanto-route-22': 'left',
  'kanto-route-23': 'left',
  'kanto-route-1': 'left',
  'pallet-town': 'left',
  'kanto-route-2': 'left',
  'kanto-route-5': 'right',
  'kanto-route-6': 'right',
  'kanto-route-7': 'top',
  'celadon-city': 'top',
  'kanto-route-8': 'top',
  'seafoam-islands': 'top',
  'digletts-cave': 'right',
  'ss-anne': 'bottom',
  'kanto-underground-path': 'left',
}

const routeNo = (key) => {
  const m = /route-(\d+)$/.exec(key)
  return m ? Number(m[1]) : null
}

/**
 * 正交连线：两点之间只走水平和垂直，一个 90° 拐角，拐角处做圆角。
 * 主要方向由较大的位移决定 —— 横向差更大就先横后竖，否则先竖后横。
 */
const orthoPath = (x1, y1, x2, y2, prefer, r = 9) => {
  const dx = x2 - x1
  const dy = y2 - y1
  if (Math.abs(dx) < 1 || Math.abs(dy) < 1) return `M${x1} ${y1}L${x2} ${y2}`
  const sx = Math.sign(dx)
  const sy = Math.sign(dy)
  const rr = Math.min(r, Math.abs(dx) / 2, Math.abs(dy) / 2)
  if (prefer === 'h' || (!prefer && Math.abs(dx) >= Math.abs(dy))) {
    // 先横后竖，拐点 (x2, y1)
    return `M${x1} ${y1}L${x2 - sx * rr} ${y1}Q${x2} ${y1} ${x2} ${y1 + sy * rr}L${x2} ${y2}`
  }
  // 先竖后横，拐点 (x1, y2)
  return `M${x1} ${y1}L${x1} ${y2 - sy * rr}Q${x1} ${y2} ${x1 + sx * rr} ${y2}L${x2} ${y2}`
}

/** 这些不是野生遭遇，不按权重显示 */
const SPECIAL = new Set([
  'gift', 'gift-egg', 'static', 'npc-trade', 'interact', 'only-one', 'pokeflute', 'roaming-grass',
])

export function RouteMapView({ query }) {
  const { indexById, game, selectGame } = useStore()
  const { data, error } = useJSON('data/routes/kanto.json')
  const { data: pins } = useJSON('data/routes/kanto-map.json')
  const [ver, setVer] = useState('firered')
  const [sel, setSel] = useState(() => query?.get('loc') || 'kanto-route-1')
  const [showOff, setShowOff] = useState(false)

  const { at, edges, box } = useMemo(() => {
    if (!pins) return { at: {}, edges: [], box: { x: 0, y: 0, w: VW, h: VH } }
    const map = {}
    let x0 = Infinity
    let x1 = -Infinity
    let y0 = Infinity
    let y1 = -Infinity
    for (const p of pins.pins) {
      const X = p.x * VW
      const Y = p.y * VH
      map[p.key] = { ...p, X, Y }
      if (X < x0) x0 = X
      if (X > x1) x1 = X
      if (Y < y0) y0 = Y
      if (Y > y1) y1 = Y
    }

    if (pins.islands?.length) {
      x0 = Math.min(x0, ARCH.x)
      x1 = Math.max(x1, ARCH.x + ARCH.w)
      y0 = Math.min(y0, ARCH.y)
      y1 = Math.max(y1, ARCH.y + ARCH.h)
    }
    return {
      at: map,
      edges: pins.edges || [],
      box: {
        x: x0 - PAD.x,
        y: y0 - PAD.top,
        w: x1 - x0 + PAD.x * 2,
        h: y1 - y0 + PAD.top + PAD.bottom,
      },
    }
  }, [pins])

  if (error) return <div className="loading">地图数据加载失败：{String(error.message || error)}</div>
  if (!data) {
    return (
      <div className="loading">
        <div className="spin" />
        <div>载入路段数据…</div>
      </div>
    )
  }

  const areas = data.areas
  const area = areas[sel]
  const recs = area?.enc?.[ver] || []

  const islands = pins?.islands || []
  const island = islands.find((i) => i.key === sel)
  const isleAreas = new Set(islands.flatMap((i) => i.areas))
  const parentIsle = islands.find((i) => i.areas.includes(sel))

  const offMap = Object.values(areas).filter(
    (a) => !a.onMap && a.enc?.[ver]?.length && !isleAreas.has(a.key),
  )

  return (
    <>
      <header className="page-head">
        <h1 className="page-title">地图</h1>
        <p className="page-sub">
          关都（火红／叶绿）· 主图按游戏内相对位置排布，七之岛在右下角 —— 点任意地点看能抓到什么
        </p>
      </header>

      {game?.key !== 'firered-leafgreen' && (
        <div className="map-warn">
          <span>当前地图只覆盖关都（火红／叶绿），其余世代的路线图还没做。</span>
          <button onClick={() => selectGame('firered-leafgreen')}>切到火红／叶绿</button>
        </div>
      )}

      <div className="map-toolbar">
        <div className="seg">
          {data.versions.map((v) => (
            <button
              key={v.key}
              className={'seg-btn' + (ver === v.key ? ' on' : '')}
              onClick={() => setVer(v.key)}
            >
              {pick(v.name)}
            </button>
          ))}
        </div>
        <div className="map-hint">
          占比为该遭遇槽在同类遭遇方式中的权重，合计 100%；不是单步遇敌的绝对概率
        </div>
      </div>

      <div className="map-grid">
        <div className="map-canvas">
          {pins && (
            <div className="map-scroll">
              <svg
                viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
                width="100%"
                role="img"
                aria-label="关都地区路线图"
              >
                {/* 七之岛：不在主图范围内，单独一块 */}
                {pins.islands?.length > 0 && (
                  <g className="map-arch">
                    <rect
                      x={ARCH.x}
                      y={ARCH.y}
                      width={ARCH.w}
                      height={ARCH.h}
                      rx="16"
                      className="arch-frame"
                    />
                    <text x={ARCH.x + 18} y={ARCH.y + 24} className="arch-title">
                      七之岛 · 关都南方海域
                    </text>
                    {pins.islands.map((is) => (
                      <g
                        key={is.key}
                        data-key={is.key}
                        className={'map-isle' + (sel === is.key ? ' on' : '')}
                        onClick={() => setSel(is.key)}
                      >
                        <title>{is.name}</title>
                        <circle cx={is.x} cy={is.y} r="11" />
                        <text
                          x={is.x}
                          y={is.y + 26}
                          textAnchor="middle"
                          className="map-label isle"
                        >
                          {is.name}
                        </text>
                      </g>
                    ))}
                  </g>
                )}

                {/* 通路 */}
                {edges.map(([a, b]) => {
                  const A = at[a]
                  const B = at[b]
                  if (!A || !B) return null
                  const sea = /sea-route/.test(a) || /sea-route/.test(b)
                  return (
                    <path
                      key={a + b}
                      d={orthoPath(A.X, A.Y, B.X, B.Y, routePref(a, b))}
                      className={'map-link' + (sea ? ' sea' : '')}
                    />
                  )
                })}

                {/* 节点白底：正交走线会从别的节点上过，这一层把线断开 */}
                <g className="map-halos">
                  {pins.pins.map((p) => {
                    const node = at[p.key]
                    return node ? <circle key={p.key} cx={node.X} cy={node.Y} r={radiusOf(p.kind) + 4.5} /> : null
                  })}
                </g>

                {/* 节点 */}
                {pins.pins.map((p) => {
                  const a = areas[p.key]
                  const node = at[p.key]
                  if (!node) return null
                  const has = !!a?.enc?.[ver]?.length
                  const on = sel === p.key
                  const no = routeNo(p.key)
                  // 城镇本来就没有野生遭遇，不该打「无遭遇」的虚线标记
                  const cls =
                    'map-node ' + p.kind + (on ? ' on' : '') + (has || p.kind === 'city' ? '' : ' bare')
                  const side = SIDE[p.key] || 'bottom'
                  const label = p.kind === 'city' ? pick(a?.name || { zh: p.key }) : CAVE_SHORT[p.key]
                  const r = radiusOf(p.kind)
                  const lx =
                    side === 'left' ? node.X - r - 7 : side === 'right' ? node.X + r + 7 : node.X
                  const ly =
                    side === 'top'
                      ? node.Y - r - 7
                      : side === 'left' || side === 'right'
                        ? node.Y + 4.5
                        : node.Y + r + 14
                  return (
                    <g key={p.key} data-key={p.key} className={cls} onClick={() => setSel(p.key)}>
                      <title>{pick(a?.name || { zh: p.key })}（{p.key.startsWith('kanto') ? '编号 ' + (no || '—') : p.kind === 'city' ? '城镇' : '地点'}）</title>
                      <circle cx={node.X} cy={node.Y} r={r} />
                      {no && p.kind === 'route' && (
                        <text x={node.X} y={node.Y + 5} textAnchor="middle" className="map-no">
                          {no}
                        </text>
                      )}
                      {label && (
                        <text
                          x={lx}
                          y={ly}
                          textAnchor={side === 'left' ? 'end' : side === 'right' ? 'start' : 'middle'}
                          className={'map-label' + (p.kind === 'city' ? ' city' : '')}
                        >
                          {label}
                        </text>
                      )}
                    </g>
                  )
                })}
              </svg>
            </div>
          )}

          <div className="map-legend">
            <span><i className="lg-dot" />城镇</span>
            <span><i className="lg-ring" />道路</span>
            <span><i className="lg-square" />洞窟</span>
            <span><i className="lg-dash" />水路</span>
            <span className="lg-mute">虚线＝无遭遇</span>
            <span className="lg-pan">← 左右滑动查看完整地图 →</span>
          </div>
        </div>

        <aside className="map-panel">
          {island ? (
            <>
              <div className="mp-head">
                <div>
                  <div className="mp-name">{island.name}</div>
                  <div className="mp-alt">七之岛 · {island.areas.length} 个地点</div>
                </div>
              </div>
              <div className="mp-off-list">
                {island.areas.map((k) =>
                  areas[k] ? (
                    <button key={k} className="mp-chip" onClick={() => setSel(k)}>
                      {pick(areas[k].name)}
                    </button>
                  ) : null,
                )}
              </div>
              <div className="mp-note">点地点名查看该处的遭遇表。</div>
            </>
          ) : !area ? (
            <div className="empty">选择左侧地图上的地点</div>
          ) : (
            <>
              <div className="mp-head">
                <div>
                  {parentIsle && (
                    <button className="mp-back" onClick={() => setSel(parentIsle.key)}>
                      ← {parentIsle.name}
                    </button>
                  )}
                  <div className="mp-name">{pick(area.name)}</div>
                  <div className="mp-alt">{altNames(area.name).join(' · ')}</div>
                </div>
                <div className="mp-count">{recs.length ? `${new Set(recs.map((r) => r.p)).size} 种` : '无遭遇'}</div>
              </div>

              {!recs.length ? (
                <div className="mp-empty">
                  本作在该地点没有野生遭遇记录。
                  <div className="mp-note">这类地点通常只作为通路或剧情场景存在。</div>
                </div>
              ) : (
                <EncTable recs={recs} indexById={indexById} methodOrder={data.methodOrder} />
              )}
            </>
          )}

          {offMap.length > 0 && (
            <div className="mp-off">
              <button className="mp-off-btn" onClick={() => setShowOff((v) => !v)}>
                其他地点（{offMap.length}）{showOff ? '收起' : '展开'}
              </button>
              {showOff && (
                <div className="mp-off-list">
                  {offMap.map((a) => (
                    <button
                      key={a.key}
                      className={'mp-chip' + (sel === a.key ? ' on' : '')}
                      onClick={() => setSel(a.key)}
                    >
                      {pick(a.name)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      <p className="map-foot">
        数据取自 PokéAPI 的遭遇表，百分数为同种遭遇方式内的槽位权重。个别地点与分层存在记录缺漏
        （例如月见山 B1F 只登记了派拉斯），实战请以游戏内为准。
      </p>
    </>
  )
}

const AREA_ZH = {
  'area-1-east': '东区',
  'area-2-north': '北区',
  'area-3-west': '西区',
  middle: '中区',
  'cinnabar-lab': '红莲研究所',
  'celadon-mansion': '玉虹大厦',
  'prize-corner': '游戏中心',
  'silph-co-7f': '西尔佛公司 7F',
  'fighting-dojo': '格斗道场',
  'pokemon-center': '宝可梦中心',
  'north-towards-pewter-city': '北段 · 往深灰市',
  'south-towards-viridian-city': '南段 · 往常磐市',
}

const areaLabel = (a) => AREA_ZH[a] || (a ? a.toUpperCase() : '主区域')

function EncTable({ recs, indexById, methodOrder }) {
  const { blocks, multi } = useMemo(() => {
    const byArea = new Map()
    for (const r of recs) {
      const id = r.aid ?? 0
      if (!byArea.has(id)) byArea.set(id, { id, label: areaLabel(r.a), recs: [] })
      byArea.get(id).recs.push(r)
    }
    let list = [...byArea.values()].sort((a, b) => a.label.localeCompare(b.label, 'zh'))
    const sig = (b) => b.recs.map((r) => `${r.m}:${r.p}:${r.r}`).sort().join('|')
    const distinct = new Set(list.map(sig)).size
    // 多个分层但遭遇表完全一致时（如 2 号道路南北段），只显示一份
    if (distinct === 1) list = [list[0]]
    return { blocks: list, multi: list.length > 1 }
  }, [recs])

  return (
    <div className="mp-body">
      {blocks.map((b) => (
        <div className="enc-area" key={b.id}>
          {multi && <div className="enc-ahead">{b.label}</div>}
          <MethodGroups recs={b.recs} indexById={indexById} methodOrder={methodOrder} />
        </div>
      ))}
    </div>
  )
}

function MethodGroups({ recs, indexById, methodOrder }) {
  const groups = useMemo(() => {
    const byMethod = new Map()
    for (const r of recs) {
      if (!byMethod.has(r.m)) byMethod.set(r.m, new Map())
      const slot = byMethod.get(r.m)
      const cur = slot.get(r.p)
      if (cur) {
        cur.r += r.r || 0
        cur.lo = Math.min(cur.lo, r.lo)
        cur.hi = Math.max(cur.hi, r.hi)
      } else {
        slot.set(r.p, { p: r.p, lo: r.lo, hi: r.hi, r: r.r || 0 })
      }
    }
    return [...byMethod.entries()]
      .sort((a, b) => (methodOrder.indexOf(a[0]) + 1 || 99) - (methodOrder.indexOf(b[0]) + 1 || 99))
      .map(([m, slot]) => [m, [...slot.values()].sort((a, b) => b.r - a.r || a.p - b.p)])
  }, [recs, methodOrder])

  return (
    <>
      {groups.map(([m, list]) => {
        const special = SPECIAL.has(m)
        const total = list.reduce((s, r) => s + r.r, 0)
        return (
          <section className="enc-method" key={m}>
            <div className="enc-mhead">
              <span>{pick(ENC_METHOD_LABEL[m] || { zh: m })}</span>
              <span className="enc-total">
                {special ? '非野生' : `${list.length} 种 · 合计 ${total}%`}
              </span>
            </div>
            {list.map((r) => {
              const p = indexById?.get?.(r.p)
              return (
                <button key={r.p} className="enc-row" onClick={() => go('/pokemon/' + r.p)}>
                  <img src={spriteUrl(r.p)} alt="" loading="lazy" />
                  <span className="enc-nm">
                    {pick(p?.name || { zh: '#' + r.p })}
                    <em className="enc-dex">#{String(r.p).padStart(3, '0')}</em>
                  </span>
                  <span className="enc-lv">
                    Lv.{r.lo}
                    {r.hi && r.hi !== r.lo ? `–${r.hi}` : ''}
                  </span>
                  {special ? (
                    <span className="enc-none">{r.r ? `${r.r}%` : '—'}</span>
                  ) : (
                    <>
                      <span className="enc-bar">
                        <i style={{ width: `${Math.max(r.r, 2)}%` }} />
                      </span>
                      <span className="enc-rate">{r.r}%</span>
                    </>
                  )}
                </button>
              )
            })}
          </section>
        )
      })}
    </>
  )
}
