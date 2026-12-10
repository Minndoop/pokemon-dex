import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store'
import { spriteUrl } from '../lib/data'
import { pick, triName, normSearch, matchName } from '../lib/format'
import { go } from '../App'
import { KanaInput } from './KanaInput'
import { readKanaOpen, writeKanaOpen } from './SearchBox'

const NAV = [
  { key: 'pokedex', label: '图鉴', ico: '◉', path: '/pokedex' },
  { key: 'moves', label: '招式', ico: '✦', path: '/moves' },
  { key: 'items', label: '道具', ico: '◈', path: '/items' },
  { key: 'guide', label: '攻略', ico: '☰', path: '/guide' },
  { key: 'jp', label: '日文', ico: 'あ', path: '/jp' },
]

export function Shell({ active, children }) {
  const { game, meta } = useStore()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark" />
          <div>
            <div className="brand-title">宝可梦攻略百科</div>
            <div className="brand-sub">POKÉDEX FIELD GUIDE</div>
          </div>
        </div>
        <nav className="nav">
          {NAV.map((n) => (
            <button
              key={n.key}
              className={'nav-item' + (active === n.key ? ' active' : '')}
              onClick={() => go(n.path)}
            >
              <span className="ico">{n.ico}</span>
              {n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          数据：PokéAPI 开放数据
          <br />
          攻略：人工整理，标注待校对
        </div>
      </aside>

      <div className="main">
        <header className="header">
          <button className="game-switch" onClick={() => setPickerOpen(true)}>
            <span className="gen-dot">第{game?.gen}世代</span>
            <span>{pick(game?.name)}</span>
            <span className="caret">▾</span>
          </button>
          <div className="spacer" />
          <button className="icon-btn" title="搜索（⌘K）" onClick={() => setSearchOpen(true)}>
            ⌕
          </button>
        </header>
        <main className="content">{children}</main>
      </div>

      <nav className="mobile-nav">
        {NAV.map((n) => (
          <button key={n.key} className={active === n.key ? 'on' : ''} onClick={() => go(n.path)}>
            <span className="ico">{n.ico}</span>
            {n.label}
          </button>
        ))}
      </nav>

      {pickerOpen && <GamePicker onClose={() => setPickerOpen(false)} />}
      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
    </div>
  )
}

function GamePicker({ onClose }) {
  const { games, generations, game, selectGame } = useStore()
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <strong style={{ fontSize: 15 }}>选择版本</strong>
          <span style={{ fontSize: 11, color: 'var(--ink-3)' }}>切换后全站内容随之过滤</span>
          <div className="spacer" />
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          {generations.map((g) => {
            const list = games.filter((x) => x.gen === g.id)
            if (!list.length) return null
            return (
              <div className="gen-block" key={g.id}>
                <div className="gt">
                  {pick(g.name)} · GEN {g.id}
                </div>
                {list.map((x) => (
                  <button
                    key={x.key}
                    className={'game-row' + (x.key === game?.key ? ' on' : '')}
                    onClick={() => {
                      selectGame(x.key)
                      onClose()
                    }}
                  >
                    <div>
                      <div className="nm">{pick(x.name)}</div>
                      <div className="alt">
                        {pick(x.name, 'ja')} · {pick(x.name, 'en')}
                      </div>
                    </div>
                    {x.key === game?.key && <span className="check">✓</span>}
                  </button>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function SearchOverlay({ onClose }) {
  const { index, moves, items, game } = useStore()
  const [q, setQ] = useState('')
  const [kana, setKana] = useState(readKanaOpen)
  const inputRef = useRef(null)

  const toggleKana = () => {
    const next = !kana
    setKana(next)
    writeKanaOpen(next)
    if (next) inputRef.current?.blur()
  }
  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const kw = normSearch(q.trim())

  const hitPoke = useMemo(() => {
    if (!kw) return []
    const res = []
    for (const p of index) {
      if (String(p.id) === kw) {
        res.unshift(p)
        continue
      }
      const names = [p.name?.zh, p.name?.ja, p.name?.en].filter(Boolean)
      if (names.some((n) => matchName(n, kw))) res.push(p)
      if (res.length > 14) break
    }
    return res.slice(0, 14)
  }, [kw, index])

  const hitMoves = useMemo(() => {
    if (!kw || !moves) return []
    const res = []
    for (const m of Object.values(moves)) {
      const names = [m.name?.zh, m.name?.ja, m.name?.en].filter(Boolean)
      if (names.some((n) => matchName(n, kw))) res.push(m)
      if (res.length > 8) break
    }
    return res.slice(0, 8)
  }, [kw, moves])

  const hitItems = useMemo(() => {
    if (!kw || !items) return []
    const res = []
    for (const it of Object.values(items)) {
      const names = [it.name?.zh, it.name?.ja, it.name?.en].filter(Boolean)
      if (names.some((n) => matchName(n, kw))) res.push(it)
      if (res.length > 8) break
    }
    return res.slice(0, 8)
  }, [kw, items])

  const nothing = kw && !hitPoke.length && !hitMoves.length && !hitItems.length

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <span style={{ color: 'var(--ink-3)' }}>⌕</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索宝可梦 / 招式 / 道具（中・日・英）"
            style={{ border: 0, outline: 0, background: 'none', flex: 1, fontSize: 15 }}
          />
          <button
            className={'kana-btn' + (kana ? ' on' : '')}
            onClick={toggleKana}
            title="假名输入：打不出日文时点这里"
          >
            あ
          </button>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          {kana && (
            <div style={{ padding: '8px 6px 4px' }}>
              <KanaInput
                onInput={(ch) => setQ((v) => v + ch)}
                onBackspace={() => setQ((v) => v.slice(0, -1))}
                onClear={() => setQ('')}
              />
            </div>
          )}
          {!kw && (
            <div style={{ padding: '18px 12px', color: 'var(--ink-3)', fontSize: 12.5 }}>
              输入中文名、日文名、英文名或图鉴编号，例如「喷火龙」「リザードン」「charizard」「6」
            </div>
          )}
          {nothing && <div className="empty">没有匹配结果</div>}
          {hitPoke.length > 0 && <div className="result-group-label">宝可梦</div>}
          {hitPoke.map((p) => (
            <button
              key={p.id}
              className="result"
              onClick={() => {
                go('/pokemon/' + p.id)
                onClose()
              }}
            >
              <img src={spriteUrl(p.id)} alt="" loading="lazy" />
              <div className="tri">
                <span className="l1">
                  {p.name?.zh || p.name?.en} <span className="mono">#{String(p.id).padStart(4, '0')}</span>
                </span>
                <span className="l2">
                  {p.name?.ja} · {p.name?.en}
                </span>
              </div>
            </button>
          ))}
          {hitMoves.length > 0 && <div className="result-group-label">招式</div>}
          {hitMoves.map((m) => (
            <button
              key={m.id}
              className="result"
              onClick={() => {
                go('/moves?q=' + encodeURIComponent(pick(m.name)))
                onClose()
              }}
            >
              <div className="tri">
                <span className="l1">{pick(m.name)}</span>
                <span className="l2">
                  {pick(m.name, 'ja')} · {pick(m.name, 'en')}
                </span>
              </div>
            </button>
          ))}
          {hitItems.length > 0 && <div className="result-group-label">道具</div>}
          {hitItems.map((it) => (
            <button
              key={it.id}
              className="result"
              onClick={() => {
                go('/items?q=' + encodeURIComponent(pick(it.name)))
                onClose()
              }}
            >
              <div className="tri">
                <span className="l1">{pick(it.name)}</span>
                <span className="l2">
                  {pick(it.name, 'ja')} · {pick(it.name, 'en')}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
