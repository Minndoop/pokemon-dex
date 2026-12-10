import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useJSON } from './lib/data'
import { DEX_ZH, setPrimaryLang } from './lib/format'

const StoreCtx = createContext(null)
export const useStore = () => useContext(StoreCtx)

const LS_KEY = 'dex.selection.v1'

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || {}
  } catch {
    return {}
  }
}

export function StoreProvider({ children }) {
  const { data: meta, error: metaError } = useJSON('data/meta.json')
  const { data: index } = useJSON('data/index.json')
  const { data: locations } = useJSON('data/locations.json')

  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (meta && index) setReady(true)
  }, [meta, index])

  const saved = useMemo(readSaved, [])
  const [gameKey, setGameKey] = useState(saved.game || 'firered-leafgreen')
  const [lang, setLang] = useState(saved.lang || 'zh')
  const [moves, setMoves] = useState(null)
  const [items, setItems] = useState(null)
  const [machines, setMachines] = useState(null)

  // 招式 / 道具体积较大，等首屏渲染完再拉
  useEffect(() => {
    if (!ready) return
    const run = () => {
      import('./lib/data').then(({ loadJSON }) => {
        loadJSON('data/moves.json').then(setMoves).catch(() => {})
        loadJSON('data/items.json').then(setItems).catch(() => {})
        loadJSON('data/machines.json').then(setMachines).catch(() => {})
      })
    }
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(run, { timeout: 1500 })
      return () => cancelIdleCallback(id)
    }
    const t = setTimeout(run, 60)
    return () => clearTimeout(t)
  }, [ready])

  const game = useMemo(() => {
    if (!meta) return null
    return meta.games.find((g) => g.key === gameKey) || meta.games.find((g) => g.gen === 3) || meta.games[0]
  }, [meta, gameKey])

  const generations = meta?.generations || []

  const indexById = useMemo(() => {
    const m = new Map()
    for (const p of index || []) m.set(p.id, p)
    return m
  }, [index])

  /** 当前游戏的主图鉴 key（如 kanto / hoenn） */
  const dexKeys = useMemo(() => (game ? game.dexes.map((d) => meta?.dexKeys?.[d]).filter(Boolean) : []), [game, meta])

  /** 图鉴名称对：[{key:'kanto', name:'关都'}] */
  const dexList = useMemo(
    () => dexKeys.map((k) => ({ key: k, name: DEX_ZH[k] || k })),
    [dexKeys]
  )

  /** 当前游戏图鉴内的宝可梦（按图鉴编号排序） */
  const gameDex = useMemo(() => {
    if (!index || !dexKeys.length) return []
    const out = []
    for (const p of index) {
      for (let i = 0; i < dexKeys.length; i++) {
        const no = p.dex[dexKeys[i]]
        if (no != null) {
          out.push({ ...p, no, di: i })
          break
        }
      }
    }
    // 先按图鉴顺序（本体 → DLC），再按图鉴内编号
    out.sort((a, b) => a.di - b.di || a.no - b.no)
    return out
  }, [index, dexKeys])

  const selectGame = useCallback((key) => {
    setGameKey(key)
    const prev = readSaved()
    localStorage.setItem(LS_KEY, JSON.stringify({ ...prev, game: key }))
  }, [])

  const selectLang = useCallback((l) => {
    setLang(l)
    const prev = readSaved()
    localStorage.setItem(LS_KEY, JSON.stringify({ ...prev, lang: l }))
  }, [])

  // 主语言要在子组件渲染前写好，pick() 才能按新顺序取值
  setPrimaryLang(lang)

  // 攻略数据（只有部分游戏有）
  const guidePath = game ? `data/guides/${game.key}.json` : null
  const { data: guide } = useJSON(guidePath)

  const value = {
    ready,
    metaError,
    meta,
    index: index || [],
    indexById,
    locations,
    moves,
    items,
    machines,
    game,
    gameKey: game?.key,
    games: meta?.games || [],
    generations,
    dexKeys,
    dexList,
    gameDex,
    selectGame,
    lang,
    selectLang,
    guide,
  }

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}
