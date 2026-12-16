import { useEffect, useMemo, useState } from 'react'
import { useJSON } from '../lib/data'
import { useStore } from '../store'
import { go } from '../App'
import {
  pick,
  padNo,
  CLASS_LABEL,
  statColor,
  typeMatchups,
  makeEvoText,
  mergeLearn,
  machineMap,
  filterEncounters,
  METHOD_LABEL,
  METHOD_ORDER,
  ENC_METHOD_LABEL,
  DEX_ZH,
  altNames,
  langOrder,
  LANG_FULL,
} from '../lib/format'
import { Sprite, TypeChip, Loading } from './ui'

const TABS = ['图鉴', '进化', '招式', '遭遇', '数据']

export function PokemonView({ id }) {
  const { data: detail } = useJSON(`data/pokemon/${id}.json`)
  const { game, meta } = useStore()
  const [tab, setTab] = useState('图鉴')
  const [shiny, setShiny] = useState(false)
  useEffect(() => setShiny(false), [id])

  if (!detail) return <Loading text="载入宝可梦数据…" />

  const total = Object.values(detail.stats || {}).reduce((a, b) => a + (b || 0), 0)
  // 当前版本图鉴优先，其次全国图鉴，最后其他地区图鉴
  const preferred = [
    ...(game?.dexes || []).map((d) => meta?.dexKeys?.[d]).filter(Boolean),
    'national',
  ]
  const dexEntries = []
  const seen = new Set()
  for (const k of preferred) {
    if (seen.has(k) || k === 'national' || detail.dex?.[k] == null) continue
    seen.add(k)
    dexEntries.push([k, detail.dex[k]])
  }

  return (
    <>
      <button className="back-btn" onClick={() => go('/pokedex')}>
        ‹ 返回图鉴
      </button>

      <div className="card hero">
        <div
          className={'hero-fig' + (shiny ? ' on' : '')}
          role="button"
          tabIndex={0}
          aria-pressed={shiny}
          title={shiny ? '点击切回普通配色' : '点击查看异色'}
          onClick={() => setShiny((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setShiny((v) => !v)
            }
          }}
        >
          <Sprite id={detail.id} className="hero-sprite" shiny={shiny} />
          <span className="shiny-dot" aria-hidden>
            ★
          </span>
        </div>
        <div>
          <div className="hero-no">
            NATIONAL #{padNo(detail.id)}
            {dexEntries.slice(0, 3).map(([k, v]) => (
              <span key={k} style={{ marginLeft: 12, color: 'var(--ink-3)' }}>
                {DEX_ZH[k] || k} #{padNo(v)}
              </span>
            ))}
          </div>
          <h1 className="hero-name">{pick(detail.name)}</h1>
          <div className="hero-name-alt">
            {altNames(detail.name).map((n, i) => (
              <span key={i}>{n}</span>
            ))}
          </div>
          <div className="hero-genus">{[pick(detail.genus), ...altNames(detail.genus)].join(' · ')}</div>
          <div className="hero-tags">
            {detail.types?.map((t) => (
              <TypeChip key={t} id={t} />
            ))}
            {detail.legendary && <span className="tag legend">传说的宝可梦</span>}
            {detail.mythical && <span className="tag myth">幻之宝可梦</span>}
            {detail.baby && <span className="tag">幼年宝可梦</span>}
            <span className="tag">第 {detail.gen} 世代</span>
          </div>
          {detail.abilities?.length > 0 && (
            <div className="hero-abs">
              <span className="hero-abs-k">特性</span>
              {detail.abilities.map((a) => (
                <span className="hero-abs-item" key={a.id + String(a.hidden)}>
                  {pick(a.name)}
                  {a.hidden && <em className="hero-abs-h">隐藏</em>}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={'tab' + (tab === t ? ' on' : '')} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === '图鉴' && <FlavorTab detail={detail} total={total} />}
      {tab === '进化' && <EvoTab detail={detail} />}
      {tab === '招式' && <MovesTab detail={detail} />}
      {tab === '遭遇' && <EncTab detail={detail} />}
      {tab === '数据' && <DataTab detail={detail} />}
    </>
  )
}

/* ------------------------------------------------------------ 特性 */
function AbilitiesCard({ detail, pad = '16px 20px' }) {
  if (!detail.abilities?.length) return null
  return (
    <div className="card" style={{ padding: pad }}>
      <div className="section-label" style={{ marginTop: 0 }}>
        特性
      </div>
      <div style={{ display: 'grid', gap: 12 }}>
        {detail.abilities.map((a) => (
          <div key={a.id + String(a.hidden)}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>
              {pick(a.name)}
              <span style={{ fontWeight: 400, color: 'var(--ink-3)', fontSize: 11, marginLeft: 8 }}>
                {altNames(a.name).join(' · ')}
              </span>
              {a.hidden && (
                <span className="tag" style={{ marginLeft: 8 }}>
                  隐藏特性
                </span>
              )}
            </div>
            {pick(a.desc) && (
              <div style={{ fontSize: 12.5, color: 'var(--ink-2)', marginTop: 2 }}>{pick(a.desc)}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ 图鉴 */
function FlavorTab({ detail, total }) {
  const langs = langOrder()
  const labels = LANG_FULL
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <AbilitiesCard detail={detail} pad="14px 18px" />
      {langs.map((l) =>
        detail.flavor?.[l] ? (
          <div className="card" style={{ padding: '14px 18px' }} key={l}>
            <div
              style={{
                fontSize: 10,
                letterSpacing: '0.12em',
                color: 'var(--ink-3)',
                fontFamily: 'var(--mono)',
                marginBottom: 5,
              }}
            >
              {labels[l]}
            </div>
            <div style={{ fontSize: 14.5, lineHeight: 1.7 }}>{detail.flavor[l]}</div>
          </div>
        ) : null
      )}
      <div className="card" style={{ padding: '14px 18px' }}>
        <div className="section-label" style={{ marginTop: 0 }}>
          基础数据
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: 14,
            marginTop: 6,
          }}
        >
          <Fact k="身高" v={`${(detail.height / 10).toFixed(1)} m`} />
          <Fact k="体重" v={`${(detail.weight / 10).toFixed(1)} kg`} />
          <Fact k="捕获率" v={detail.capture ?? '—'} />
          <Fact k="孵化周期" v={detail.hatch != null ? `${detail.hatch} 轮` : '—'} />
          <Fact k="种族值总和" v={total} />
          <Fact
            k="性别比例"
            v={
              detail.genderRate === -1
                ? '无性别'
                : `♀ ${(detail.genderRate / 8) * 100}% / ♂ ${((8 - detail.genderRate) / 8) * 100}%`
            }
          />
        </div>
      </div>
    </div>
  )
}

function Fact({ k, v }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>{k}</div>
      <div style={{ fontSize: 15, fontWeight: 700, fontFamily: 'var(--mono)' }}>{v}</div>
    </div>
  )
}

/* ------------------------------------------------------------ 进化 */
function EvoTab({ detail }) {
  const { items, moves, meta, locations, indexById } = useStore()
  const evoText = useMemo(
    () => makeEvoText({ items, moves, meta, locations, species: Object.fromEntries(indexById) }),
    [items, moves, meta, locations, indexById]
  )
  const nodes = detail.evolution || []
  const roots = nodes.filter((n) => !n.from)

  if (nodes.length <= 1) {
    return (
      <div className="card" style={{ padding: '18px 20px' }}>
        <div style={{ fontSize: 13.5, color: 'var(--ink-2)' }}>
          这只宝可梦没有进化关系（不进化，也没有进化前形态）。
        </div>
      </div>
    )
  }

  return (
    <div className="card" style={{ padding: '18px 20px' }}>
      <div style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 14 }}>
        条件按最新资料整理；不同版本可能略有差异。
      </div>
      <div className="evo-chain">
        {roots.map((r) => (
          <div className={'evo-row' + (kidsOf(nodes, r.id).length > 1 ? ' top' : '')} key={r.id}>
            <NodeCard node={r} cur={detail.id} />
            <Chain from={r.id} nodes={nodes} cur={detail.id} evoText={evoText} />
          </div>
        ))}
      </div>
    </div>
  )
}

const kidsOf = (nodes, id) => nodes.filter((n) => n.from === id)

/** 单支横排，多支分行 */
function Chain({ from, nodes, cur, evoText }) {
  const kids = nodes.filter((n) => n.from === from)
  if (!kids.length) return null

  const renderOne = (k, nested) => (
    <div className={'evo-row' + (kidsOf(nodes, k.id).length > 1 ? ' top' : '')} key={k.id}>
      <Arrow conds={k.conds} evoText={evoText} />
      <NodeCard node={k} cur={cur} />
      {nested && <Chain from={k.id} nodes={nodes} cur={cur} evoText={evoText} />}
    </div>
  )

  if (kids.length === 1) {
    const k = kids[0]
    return (
      <>
        <Arrow conds={k.conds} evoText={evoText} />
        <NodeCard node={k} cur={cur} />
        <Chain from={k.id} nodes={nodes} cur={cur} evoText={evoText} />
      </>
    )
  }

  return <div className="evo-branches">{kids.map((k) => renderOne(k, true))}</div>
}

function NodeCard({ node, cur }) {
  return (
    <button
      className={'evo-node' + (node.id === cur ? ' cur' : '')}
      onClick={() => node.id !== cur && go('/pokemon/' + node.id)}
    >
      <Sprite id={node.id} />
      <span className="nm">{pick(node.name)}</span>
      <span className="nm2">{altNames(node.name)[0]}</span>
    </button>
  )
}

function Arrow({ conds, evoText }) {
  const langs = langOrder()
  const texts = langs.map((l) =>
    conds.length ? conds.map((c) => evoText(c, l)).filter(Boolean).join(' / ') : l === 'zh' ? '特殊条件' : ''
  )
  return (
    <span className="evo-arrow">
      <span className="ar">→</span>
      <span>{texts[0]}</span>
      <span style={{ fontSize: 9.5, opacity: 0.7 }}>{texts[1]}</span>
      <span style={{ fontSize: 9.5, opacity: 0.7 }}>{texts[2]}</span>
    </span>
  )
}

/* ------------------------------------------------------------ 招式 */
function MovesTab({ detail }) {
  const { game, moves, machines, meta } = useStore()
  const [method, setMethod] = useState(null)

  const learn = useMemo(() => mergeLearn(detail, game.vg), [detail, game])
  const mm = useMemo(() => machineMap(machines, game.vg), [machines, game])
  const keys = useMemo(
    () =>
      Object.keys(learn).sort(
        (a, b) => (METHOD_ORDER.indexOf(a) + 1 || 99) - (METHOD_ORDER.indexOf(b) + 1 || 99)
      ),
    [learn]
  )
  const active = method && learn[method] ? method : keys[0]

  if (!keys.length) {
    return (
      <div className="card" style={{ padding: '18px 20px', fontSize: 13.5, color: 'var(--ink-2)' }}>
        {pick(game?.name)} 中没有这只宝可梦的学招数据（可能本作无法获得）。
      </div>
    )
  }

  const rows = learn[active] || []
  const isLevel = active === 'level-up'
  const isMachine = active === 'machine'

  return (
    <>
      <div className="chips" style={{ marginBottom: 12 }}>
        {keys.map((k) => (
          <button key={k} className={'chip' + (k === active ? ' on' : '')} onClick={() => setMethod(k)}>
            {pick(METHOD_LABEL[k] || { zh: k })}
            <span style={{ opacity: 0.55, marginLeft: 5, fontFamily: 'var(--mono)' }}>
              {learn[k].length}
            </span>
          </button>
        ))}
      </div>

      <div className="card table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th style={{ width: 62 }}>{isMachine ? '机器' : isLevel ? '等级' : '—'}</th>
              <th>招式</th>
              <th style={{ width: 66 }}>属性</th>
              <th style={{ width: 54 }}>分类</th>
              <th style={{ width: 46 }}>威力</th>
              <th style={{ width: 46 }}>命中</th>
              <th style={{ width: 42 }}>PP</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ mid, lv }) => {
              const m = moves?.[mid]
              if (!m) return null
              return (
                <tr key={mid}>
                  <td className="num" style={{ color: 'var(--ink-3)' }}>
                    {isMachine ? mm[mid] || '—' : isLevel ? lv || '—' : '—'}
                  </td>
                  <td>
                    <div className="tri">
                      <span className="l1">
                        {pick(m.name)}
                        {pick(m.desc) ? (
                          <span style={{ fontWeight: 400, color: 'var(--ink-3)', fontSize: 11 }}>
                            {' '}
                            — {pick(m.desc).slice(0, 30)}
                          </span>
                        ) : null}
                      </span>
                      <span className="l2">{altNames(m.name).join(' · ')}</span>
                    </div>
                  </td>
                  <td>
                    <TypeChip id={m.type} small />
                  </td>
                  <td style={{ fontSize: 11.5, color: 'var(--ink-2)' }}>
                    {pick(CLASS_LABEL[m.cls] || { zh: '—' })}
                  </td>
                  <td className="num">{m.power ?? '—'}</td>
                  <td className="num">{m.acc ?? '—'}</td>
                  <td className="num">{m.pp ?? '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="note">
        数据来源：PokéAPI 按版本组划分的学招表（{pick(game?.name)}）。招式机编号依本版本编号显示。
      </div>
    </>
  )
}

/* ------------------------------------------------------------ 遭遇 */
function EncTab({ detail }) {
  const { game, locations, guide } = useStore()
  const rows = useMemo(() => filterEncounters(detail, game), [detail, game])

  const groups = useMemo(() => {
    const map = new Map()
    for (const r of rows) {
      if (!map.has(r.loc)) map.set(r.loc, [])
      map.get(r.loc).push(r)
    }
    return [...map.entries()]
      .map(([loc, recs]) => ({
        loc,
        name: locations?.[loc]?.name,
        key: locations?.[loc]?.key,
        recs: recs.sort((a, b) => (a.min || 0) - (b.min || 0)),
      }))
      .sort((a, b) => (pick(a.name) || '').localeCompare(pick(b.name) || '', 'zh', { numeric: true }))
  }, [rows, locations])

  const guideByLoc = useMemo(() => {
    const m = new Map()
    for (const s of guide?.sections || []) if (s.loc) m.set(s.loc, s.id)
    return m
  }, [guide])

  if (!rows.length) {
    return (
      <div className="card" style={{ padding: '18px 20px', fontSize: 13.5, color: 'var(--ink-2)' }}>
        {pick(game?.name)} 中没有这只宝可梦的野外遭遇记录。
        <div style={{ marginTop: 6, color: 'var(--ink-3)', fontSize: 12 }}>
          可能本作无法获得，或只能通过进化 / 交换 / NPC 赠送获得。
        </div>
      </div>
    )
  }

  return (
    <>
      <div style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 10 }}>
        共 {groups.length} 个地点 · 百分比为该遭遇槽的权重，非绝对出现率
      </div>
      {groups.map((g) => (
        <div className="loc-group" key={g.loc}>
          <div className="loc-head">
            {pick(g.name) || '未知地点'}
            <span className="alt">{altNames(g.name).join(' · ')}</span>
            <div className="loc-acts">
              {game?.key === 'firered-leafgreen' && (
                <button className="badge-tm" onClick={() => go('/map?loc=' + g.key)}>
                  地图
                </button>
              )}
              {guideByLoc.has(g.key) && (
                <button className="badge-tm" onClick={() => go('/guide/' + guideByLoc.get(g.key))}>
                  查看攻略
                </button>
              )}
            </div>
          </div>
          <div className="loc-body">
            {g.recs.map((r, i) => (
              <span className="enc-pill" key={i}>
                <span>{pick(ENC_METHOD_LABEL[r.m] || { zh: r.m })}</span>
                <span className="lv">
                  Lv.{r.min}
                  {r.max !== r.min ? `-${r.max}` : ''}
                </span>
                {r.r ? <span className="rate">{r.r}%</span> : null}
              </span>
            ))}
          </div>
        </div>
      ))}
    </>
  )
}

/* ------------------------------------------------------------ 属性相性 */
function MatchupBlock({ types }) {
  const { meta, game } = useStore()
  const gen = game?.gen || 9
  const g = useMemo(() => typeMatchups(types, meta?.efficacy, gen), [types, meta, gen])
  const rows = [
    { k: 'weak4', mult: '×4', name: '弱点', tone: 'bad' },
    { k: 'weak2', mult: '×2', name: '弱点', tone: 'bad' },
    { k: 'resist2', mult: '×½', name: '抵抗', tone: 'good' },
    { k: 'resist4', mult: '×¼', name: '抵抗', tone: 'good' },
    { k: 'immune', mult: '×0', name: '免疫', tone: 'mute' },
  ]

  return (
    <div className="card" style={{ padding: '16px 20px' }}>
      <div className="section-label" style={{ marginTop: 0 }}>
        属性相性
      </div>
      {rows.map((r) =>
        g[r.k].length ? (
          <div className="mu-row" key={r.k}>
            <span className={'mu-tag ' + r.tone}>
              <b>{r.mult}</b>
              <i>{r.name}</i>
            </span>
            <span className="mu-chips">
              {g[r.k].map((id) => (
                <TypeChip key={id} id={id} small />
              ))}
            </span>
          </div>
        ) : null
      )}
      <div className="mu-hint">
        按第{gen}世代规则计算 · 受到上述属性攻击时的伤害倍率，未列出的属性为 ×1
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ 数据 */
function DataTab({ detail }) {
  const { meta } = useStore()
  const total = Object.values(detail.stats || {}).reduce((a, b) => a + (b || 0), 0)
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <MatchupBlock types={detail.types} />

      <div className="card" style={{ padding: '16px 20px' }}>
        <div className="section-label" style={{ marginTop: 0 }}>
          种族值
        </div>
        <div className="stats">
          {meta?.statOrder?.map((sid) => {
            const v = detail.stats?.[sid] ?? 0
            return (
              <div className="stat" key={sid}>
                <span className="stat-name">{pick(meta.stats[sid])}</span>
                <span className="stat-val">{v}</span>
                <span className="stat-track">
                  <span
                    className="stat-fill"
                    style={{ width: `${Math.min(100, (v / 160) * 100)}%`, background: statColor(v) }}
                  />
                </span>
              </div>
            )
          })}
          <div className="stat-total">
            <span style={{ color: 'var(--ink-2)' }}>合计</span>
            <span className="stat-val">{total}</span>
            <span />
          </div>
        </div>
      </div>

      <AbilitiesCard detail={detail} />

      {detail.forms?.length > 0 && (
        <div className="card" style={{ padding: '16px 20px' }}>
          <div className="section-label" style={{ marginTop: 0 }}>
            其他形态
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {detail.forms.map((f) => (
              <span key={f.id} className="enc-pill">
                {f.key}
                {f.types?.map((t) => (
                  <TypeChip key={t} id={t} small />
                ))}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
