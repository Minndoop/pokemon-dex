import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { useJSON, asset, spriteUrl } from '../lib/data'
import { pick, altNames, ENC_METHOD_LABEL } from '../lib/format'
import { go } from '../App'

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
  const [showIsles, setShowIsles] = useState(false)

  if (error) return <div className="loading">地图数据加载失败：{String(error.message || error)}</div>
  if (!data || !pins) {
    return (
      <div className="loading">
        <div className="spin" />
        <div>载入地图…</div>
      </div>
    )
  }

  const areas = data.areas
  const area = areas[sel]
  const recs = area?.enc?.[ver] || []

  const islands = pins.islands || []
  const pages = pins.pages || []
  const subAreas = pins.subAreas || {}
  const island = islands.find((i) => i.key === sel)

  // 当前选中的地点属于哪个七岛分页；不属于则显示关都主图
  const isleKey =
    island?.key ||
    islands.find((i) => i.areas.includes(sel))?.key ||
    (Object.keys(subAreas).find((k) => subAreas[k].includes(sel)) &&
      islands.find((i) => i.areas.includes(Object.keys(subAreas).find((k) => subAreas[k].includes(sel))))?.key)
  const page = pages.find((p) => p.isles.includes(isleKey))
  const viewPins = page
    ? page.isles.map((k) => islands.find((i) => i.key === k)).filter(Boolean)
    : pins.pins
  const isleAreas = new Set([...islands.flatMap((i) => i.areas), ...Object.values(subAreas).flat()])
  // 七岛遗迹的七个房间归属「七岛遗迹」，面包屑要多跳一层
  const parentArea = Object.keys(subAreas).find((k) => subAreas[k].includes(sel))
  const parentIsle =
    islands.find((i) => i.areas.includes(sel)) ||
    (parentArea ? islands.find((i) => i.areas.includes(parentArea)) : null)
  const subs = subAreas[sel] || []

  const offMap = Object.values(areas).filter(
    (a) => !a.onMap && a.enc?.[ver]?.length && !isleAreas.has(a.key),
  )

  return (
    <>
      <header className="page-head">
        <h1 className="page-title">地图</h1>
        <p className="page-sub">
          关都（火红／叶绿）· 按游戏内城镇地图重绘，白点为可点地点，七之岛分三页收在同一处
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
          <div className="map-views">
            <button
              className={'mv-btn' + (page ? '' : ' on')}
              onClick={() => setSel('pallet-town')}
            >
              关都
            </button>
            {pages.map((p) => (
              <button
                key={p.key}
                className={'mv-btn' + (page?.key === p.key ? ' on' : '')}
                onClick={() => setSel(p.isles[0])}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="map-scroll">
            <svg
              viewBox={`0 0 ${pins.w} ${pins.h}`}
              className="gm"
              role="img"
              aria-label={page ? `七之岛 ${page.label}` : '关都地区城镇地图'}
            >
              <image
                href={asset(page ? page.img : pins.img)}
                x="0"
                y="0"
                width={pins.w}
                height={pins.h}
                preserveAspectRatio="none"
              />
              {viewPins.map((p) => {
                const on = sel === p.key
                const isle = p.kind === 'isle' || p.page
                const r = p.kind === 'route' ? 6.8 : isle ? 7.2 : 4.8
                const nm = isle ? p.name : pick(areas[p.key]?.name || { zh: p.key })
                return (
                  <g
                    key={p.key}
                    data-key={p.key}
                    className={'gm-pin ' + p.kind + (on ? ' on' : '')}
                    onClick={() => setSel(p.key)}
                  >
                    <title>{nm}</title>
                    <circle cx={p.x} cy={p.y} r={r} />
                    {p.kind === 'route' && (
                      <text x={p.x} y={p.y + 2.6} textAnchor="middle" className="gm-no">
                        {p.short}
                      </text>
                    )}
                    {p.short && p.kind === 'place' && (
                      <text
                        x={p.side === 'left' ? p.x - 9 : p.side === 'right' ? p.x + 9 : p.x}
                        y={p.side === 'top' ? p.y - 9 : p.side === 'bottom' ? p.y + 15 : p.y + 3.6}
                        textAnchor={
                          p.side === 'left' ? 'end' : p.side === 'right' ? 'start' : 'middle'
                        }
                        className="gm-tag"
                      >
                        {p.short}
                      </text>
                    )}
                    <text
                      x={p.x}
                      y={isle ? p.y - 13 : p.y - 11}
                      textAnchor="middle"
                      className={isle ? 'gm-name isle' : 'gm-name'}
                    >
                      {nm}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="map-legend">
            <span><i className="lg-dot" />可点地点</span>
            <span><i className="lg-num">7</i>数字＝道路编号</span>
            <span className="lg-mute">
              {page ? '底图按游戏内 TOWN MAP 重绘，七岛分三页' : '底图按游戏内 TOWN MAP 重绘，不含英文标注'}
            </span>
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
                  {parentArea ? (
                    <button className="mp-back" onClick={() => setSel(parentArea)}>
                      ← {pick(areas[parentArea]?.name || { zh: parentArea })}
                    </button>
                  ) : (
                    parentIsle && (
                      <button className="mp-back" onClick={() => setSel(parentIsle.key)}>
                        ← {parentIsle.name}
                      </button>
                    )
                  )}
                  <div className="mp-name">{pick(area.name)}</div>
                  <div className="mp-alt">{altNames(area.name).join(' · ')}</div>
                </div>
                <div className="mp-count">
                  {recs.length ? `${new Set(recs.map((r) => r.p)).size} 种` : '无遭遇'}
                </div>
              </div>

              {subs.length > 0 && (
                <div className="mp-sub">
                  <div className="mp-sub-h">内部房间（{subs.length}）</div>
                  <div className="mp-off-list">
                    {subs.map((k) =>
                      areas[k] ? (
                        <button key={k} className="mp-chip" onClick={() => setSel(k)}>
                          {pick(areas[k].name)}
                        </button>
                      ) : null,
                    )}
                  </div>
                </div>
              )}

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

          {islands.length > 0 && (
            <div className="mp-off">
              <button className="mp-off-btn" onClick={() => setShowIsles((v) => !v)}>
                七之岛 · 南方海域{showIsles ? '收起' : '展开'}
              </button>
              {showIsles && (
                <div className="mp-off-list">
                  {islands.map((i) => (
                    <button
                      key={i.key}
                      className={'mp-chip' + (sel === i.key ? ' on' : '')}
                      onClick={() => setSel(i.key)}
                    >
                      {i.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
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
        地形底图取自游戏内的城镇地图（TOWN MAP），点位按原图像素对齐；路号与洞窟名称为后加标注。
        遭遇数据取自 PokéAPI，百分数为同种遭遇方式内的槽位权重，个别地点与分层存在记录缺漏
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
