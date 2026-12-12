import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store'
import { go } from '../App'
import { pick, altNames, TYPE_COLORS, padNo, REAL_TYPES } from '../lib/format'
import { Sprite, TypeChip } from './ui'

const FILTER_KEY = 'dex.pokedex.filter.v1'

function readFilter() {
  try {
    return JSON.parse(sessionStorage.getItem(FILTER_KEY)) || {}
  } catch {
    return {}
  }
}

export function PokedexView() {
  const { game, gameDex, index, meta, dexList } = useStore()
  const [q, setQ] = useState(() => readFilter().q || '')
  const [type, setType] = useState(() => readFilter().type ?? null)
  const [scope, setScope] = useState(() => readFilter().scope || 'game')

  // 从详情页返回、刷新页面都保持筛选条件
  useEffect(() => {
    try {
      sessionStorage.setItem(FILTER_KEY, JSON.stringify({ q, type, scope }))
    } catch {}
  }, [q, type, scope])

  const source = scope === 'game' ? gameDex : index.map((p) => ({ ...p, no: p.id }))

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return source.filter((p) => {
      if (type && !p.types.includes(type)) return false
      if (!kw) return true
      if (String(p.id) === kw || String(p.no) === kw) return true
      return [p.name?.zh, p.name?.ja, p.name?.en]
        .filter(Boolean)
        .some((n) => n.toLowerCase().includes(kw))
    })
  }, [source, q, type])

  return (
    <>
      <h1 className="page-title">图鉴</h1>
      <p className="page-sub">
        {[pick(game?.name), ...altNames(game?.name)].filter(Boolean).join(' · ')} ｜ 收录 {gameDex.length} 只
        {dexList.length ? ` （${dexList.map((d) => d.name).join(' / ')}）` : ''}
      </p>

      <div className="row" style={{ marginBottom: 12 }}>
        <div className="search-box">
          <span style={{ color: 'var(--ink-3)' }}>⌕</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索名称或编号…"
            inputMode="search"
          />
        </div>
        <div className="chips">
          <button className={'chip' + (scope === 'game' ? ' on' : '')} onClick={() => setScope('game')}>
            本作图鉴
          </button>
          <button className={'chip' + (scope === 'all' ? ' on' : '')} onClick={() => setScope('all')}>
            全国图鉴
          </button>
        </div>
      </div>

      <div className="chips" style={{ marginBottom: 16 }}>
        <button className={'chip' + (type === null ? ' on' : '')} onClick={() => setType(null)}>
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

      {list.length === 0 ? (
        <div className="empty">没有匹配的宝可梦</div>
      ) : (
        <div className="dex-grid">
          {list.map((p) => (
            <DexCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </>
  )
}

function DexCard({ p }) {
  return (
    <button className="dex-card" onClick={() => go('/pokemon/' + p.id)}>
      <div
        className="bg-type"
        style={{ background: TYPE_COLORS[p.types?.[0]] || '#888' }}
        aria-hidden
      />
      <span className="no">No.{padNo(p.no)}</span>
      <Sprite id={p.id} />
      <span className="nm">{pick(p.name)}</span>
      <span className="alt">{altNames(p.name).join(' · ')}</span>
      <span className="types">
        {p.types?.map((t) => (
          <TypeChip key={t} id={t} small />
        ))}
      </span>
    </button>
  )
}
