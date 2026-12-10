import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { pick, CLASS_LABEL, machineMap, TYPE_COLORS, REAL_TYPES } from '../lib/format'
import { TypeChip } from './ui'

export function MovesView({ query }) {
  const { moves, meta, game, machines } = useStore()
  const [q, setQ] = useState(query?.get('q') || '')
  const [type, setType] = useState(null)
  const [cls, setCls] = useState(null)
  const [onlyTM, setOnlyTM] = useState(false)
  const [limit, setLimit] = useState(120)

  const mm = useMemo(() => machineMap(machines, game?.vg || []), [machines, game])

  const list = useMemo(() => {
    if (!moves) return []
    const kw = q.trim().toLowerCase()
    return Object.values(moves).filter((m) => {
      if (type && m.type !== type) return false
      if (cls && m.cls !== cls) return false
      if (onlyTM && !mm[m.id]) return false
      if (!kw) return true
      return [m.name?.zh, m.name?.ja, m.name?.en, m.key]
        .filter(Boolean)
        .some((n) => n.toLowerCase().includes(kw))
    })
  }, [moves, q, type, cls, onlyTM, mm])

  if (!moves) {
    return (
      <div className="loading">
        <div className="spin" />
        <div>载入招式数据…</div>
      </div>
    )
  }

  return (
    <>
      <h1 className="page-title">招式</h1>
      <p className="page-sub">
        全 {Object.keys(moves).length} 个招式 · {pick(game?.name)} 招式机 {Object.keys(mm).length} 个
      </p>

      <div className="row" style={{ marginBottom: 10 }}>
        <div className="search-box">
          <span style={{ color: 'var(--ink-3)' }}>⌕</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索招式名（中・日・英）"
            inputMode="search"
          />
        </div>
        <button className={'chip' + (onlyTM ? ' on' : '')} onClick={() => setOnlyTM(!onlyTM)}>
          仅本作招式机
        </button>
      </div>

      <div className="chips" style={{ marginBottom: 8 }}>
        <button className={'chip' + (!type ? ' on' : '')} onClick={() => setType(null)}>
          全部属性
        </button>
        {REAL_TYPES.map((id) => [id, meta?.types?.[id]]).map(([id, names]) => (
          <button
            key={id}
            className={'chip' + (type === Number(id) ? ' on' : '')}
            style={
              type === Number(id)
                ? { background: TYPE_COLORS[id], borderColor: TYPE_COLORS[id], color: '#fff' }
                : { borderColor: TYPE_COLORS[id] + '66' }
            }
            onClick={() => setType(type === Number(id) ? null : Number(id))}
          >
            {pick(names)}
          </button>
        ))}
      </div>

      <div className="chips" style={{ marginBottom: 14 }}>
        {['physical', 'special', 'status'].map((c) => (
          <button
            key={c}
            className={'chip' + (cls === c ? ' on' : '')}
            onClick={() => setCls(cls === c ? null : c)}
          >
            {pick(CLASS_LABEL[c])}
          </button>
        ))}
        <span style={{ fontSize: 12, color: 'var(--ink-3)', marginLeft: 6, alignSelf: 'center' }}>
          共 {list.length} 条
        </span>
      </div>

      {list.length === 0 ? (
        <div className="empty">没有匹配的招式</div>
      ) : (
        <div className="card table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 56 }}>机号</th>
                <th>招式</th>
                <th style={{ width: 64 }}>属性</th>
                <th style={{ width: 50 }}>分类</th>
                <th style={{ width: 44 }}>威力</th>
                <th style={{ width: 44 }}>命中</th>
                <th style={{ width: 40 }}>PP</th>
              </tr>
            </thead>
            <tbody>
              {list.slice(0, limit).map((m) => (
                <tr key={m.id}>
                  <td>
                    {mm[m.id] ? <span className="badge-tm">{mm[m.id]}</span> : <span style={{ color: 'var(--line-strong)' }}>—</span>}
                  </td>
                  <td>
                    <div className="tri">
                      <span className="l1">{pick(m.name)}</span>
                      <span className="l2">
                        {pick(m.name, 'ja')} · {pick(m.name, 'en')}
                      </span>
                      {m.desc?.zh && <span className="desc">{m.desc.zh}</span>}
                    </div>
                  </td>
                  <td>
                    <TypeChip id={m.type} small />
                  </td>
                  <td style={{ fontSize: 11.5, color: 'var(--ink-2)' }}>{pick(CLASS_LABEL[m.cls] || { zh: '—' })}</td>
                  <td className="num">{m.power ?? '—'}</td>
                  <td className="num">{m.acc ?? '—'}</td>
                  <td className="num">{m.pp ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.length > limit && (
            <div style={{ padding: 14, textAlign: 'center' }}>
              <button className="chip" onClick={() => setLimit(limit + 200)}>
                再显示 200 条（剩余 {list.length - limit}）
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
