import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { StoreProvider, useStore } from './store'
import { Shell } from './components/Shell'
import { PokedexView } from './components/Pokedex'
import { PokemonView } from './components/Pokemon'
import { MovesView } from './components/Moves'
import { ItemsView } from './components/Items'
import { GuideView } from './components/Guide'
import { RouteMapView } from './components/RouteMap'
import { JpView } from './components/JpPhrases'

function parseHash() {
  const raw = (location.hash || '#/pokedex').slice(1) || '/pokedex'
  const [path, qs] = raw.split('?')
  const segs = path.split('/').filter(Boolean)
  return { raw, segs, query: new URLSearchParams(qs || '') }
}

/** 每个路由上次停留的滚动位置（仅内存，刷新即失效） */
const scrollMem = new Map()
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

function useRoute() {
  const [route, setRoute] = useState(parseHash)
  const routeRef = useRef(route)

  useEffect(() => {
    const onHash = () => {
      // 此刻 DOM 仍是旧页面，记下离开时的位置
      scrollMem.set(routeRef.current.raw, window.scrollY)
      const next = parseHash()
      routeRef.current = next
      setRoute(next)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // 新页面渲染完再落位：有记录则还原，没有则回到顶部
  useLayoutEffect(() => {
    const y = scrollMem.get(route.raw) || 0
    window.scrollTo(0, y)
    if (y > 0) {
      const raf = requestAnimationFrame(() => window.scrollTo(0, y))
      return () => cancelAnimationFrame(raf)
    }
  }, [route.raw])

  return route
}

export const go = (p) => {
  const next = p.startsWith('/') ? p : '/' + p
  // 点的就是当前页：直接回顶部并清掉记忆
  if ('#' + next === location.hash) {
    scrollMem.delete(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  location.hash = next
}

function Routes() {
  const { ready, metaError } = useStore()
  const { segs, query } = useRoute()
  const [seg, id] = segs

  if (metaError) {
    return (
      <div className="loading">
        <div>数据加载失败：{String(metaError.message || metaError)}</div>
      </div>
    )
  }
  if (!ready) {
    return (
      <div className="loading">
        <div className="spin" />
        <div>正在载入图鉴数据…</div>
      </div>
    )
  }

  let view = <PokedexView />
  if (seg === 'pokemon' && id) view = <PokemonView id={Number(id)} />
  else if (seg === 'moves') view = <MovesView query={query} />
  else if (seg === 'items') view = <ItemsView query={query} />
  else if (seg === 'guide') view = <GuideView anchor={id} />
  else if (seg === 'map') view = <RouteMapView query={query} />
  else if (seg === 'jp') view = <JpView />
  else if (seg === 'jp') view = <JpView />

  return <Shell active={seg === 'pokemon' ? 'pokedex' : seg || 'pokedex'}>{view}</Shell>
}

export default function App() {
  return (
    <StoreProvider>
      <Routes />
    </StoreProvider>
  )
}
