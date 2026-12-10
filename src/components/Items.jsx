import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { go } from '../App'
import { pick, ITEM_CAT_ZH } from '../lib/format'

export function ItemsView({ query }) {
  const { items, game, guide } = useStore()
  const [q, setQ] = useState(query?.get('q') || '')
  const [cat, setCat] = useState('')
  const [allGen, setAllGen] = useState(false)
  const [limit, setLimit] = useState(150)

  /** 攻略里出现过的道具 → 获得方式 */
  const guideIndex = useMemo(() => {
    const m = new Map()
    for (const s of guide?.sections || []) {
      for (const e of s.entries || []) {
        if (e.type !== 'item' && e.type !== 'tm') continue
        const key = e.name?.zh || e.name?.en
        if (!key) continue
        if (!m.has(key)) m.set(key, [])
        m.get(key).push({ how: e.how, qty: e.qty, section: s })
      }
    }
    return m
  }, [guide])

  const gen = game?.gen || 9

  const pool = useMemo(() => {
    if (!items) return []
    return Object.values(items).filter((it) => allGen || it.gen == null || it.gen <= gen)
  }, [items, allGen, gen])

  const cats = useMemo(() => {
    const map = new Map()
    for (const it of pool) if (!map.has(it.cat)) map.set(it.cat, it.catName)
    return [...map.entries()].sort((a, b) => a[0] - b[0])
  }, [pool])

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return pool
      .filter((it) => {
        if (cat && String(it.cat) !== cat) return false
        if (!kw) return true
        return [it.name?.zh, it.name?.ja, it.name?.en, it.key]
          .filter(Boolean)
          .some((n) => n.toLowerCase().includes(kw))
      })
      .sort((a, b) => a.id - b.id)
  }, [pool, q, cat])

  if (!items) {
    return (
      <div className="loading">
        <div className="spin" />
        <div>载入道具数据…</div>
      </div>
    )
  }

  return (
    <>
      <h1 className="page-title">道具</h1>
      <p className="page-sub">
        当前版本 {pick(game?.name)} · 可查 {pool.length} 件
        {guide ? ' · 已关联攻略获得方式' : ' · 该版本攻略待补'}
      </p>

      <div className="row" style={{ marginBottom: 12 }}>
        <div className="search-box">
          <span style={{ color: 'var(--ink-3)' }}>⌕</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索道具名（中・日・英）"
            inputMode="search"
          />
        </div>
        <select
          className="chip"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          style={{ padding: '8px 12px', background: 'var(--surface)' }}
        >
          <option value="">全部分类</option>
          {cats.map(([id, names]) => (
            <option key={id} value={String(id)}>
              {ITEM_CAT_ZH[id] || pick(names) || `分类 ${id}`}
            </option>
          ))}
        </select>
        <button className={'chip' + (allGen ? ' on' : '')} onClick={() => setAllGen(!allGen)}>
          {allGen ? '含后续世代' : '仅本世代及以前'}
        </button>
      </div>

      {list.length === 0 ? (
        <div className="empty">没有匹配的道具</div>
      ) : (
        <div className="card">
          {list.slice(0, limit).map((it) => {
            const found = guideIndex.get(it.name?.zh) || guideIndex.get(it.name?.en)
            return (
              <div className="list-row" key={it.id}>
                <div>
                  <div className="tri">
                    <span className="l1">
                      {pick(it.name) || pick(it.name, 'en')}
                      {it.gen && (
                        <span
                          style={{
                            fontFamily: 'var(--mono)',
                            fontSize: 9.5,
                            color: 'var(--ink-3)',
                            marginLeft: 6,
                          }}
                        >
                          GEN {it.gen}
                        </span>
                      )}
                    </span>
                    <span className="l2">
                      {pick(it.name, 'ja') || '—'} · {pick(it.name, 'en') || '—'}
                    </span>
                  </div>
                  {(it.effect?.zh || it.desc?.zh) && (
                    <div className="desc">{it.effect?.zh || it.desc?.zh}</div>
                  )}
                  {found?.slice(0, 2).map((f, i) => (
                    <div
                      key={i}
                      style={{ fontSize: 11.5, color: 'var(--accent)', marginTop: 3, cursor: 'pointer' }}
                      onClick={() => go('/guide/' + f.section.id)}
                    >
                      ▸ {pick(f.section.title)}：{f.how}
                      {f.qty ? ` ×${f.qty}` : ''}
                    </div>
                  ))}
                </div>
                <div style={{ textAlign: 'right', minWidth: 96 }}>
                  <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>
                    {ITEM_CAT_ZH[it.cat] || pick(it.catName) || ''}
                  </div>
                  {it.cost > 0 && (
                    <div className="mono" style={{ fontSize: 11.5 }}>
                      ¥{it.cost}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
          {list.length > limit && (
            <div style={{ padding: 14, textAlign: 'center' }}>
              <button className="chip" onClick={() => setLimit(limit + 250)}>
                再显示 250 件（剩余 {list.length - limit}）
              </button>
            </div>
          )}
        </div>
      )}
      <div className="note">
        道具说明来自 PokéAPI 多语言文本；「▸ 获得方式」由人工整理的攻略数据匹配而来，仅在已收录攻略的版本中显示。
      </div>
    </>
  )
}
