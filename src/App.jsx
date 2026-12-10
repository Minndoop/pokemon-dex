import { useEffect, useState } from 'react'
import { StoreProvider, useStore } from './store'
import { Shell } from './components/Shell'
import { PokedexView } from './components/Pokedex'
import { PokemonView } from './components/Pokemon'
import { MovesView } from './components/Moves'
import { ItemsView } from './components/Items'
import { GuideView } from './components/Guide'
import { JpView } from './components/JpPhrases'

function parseHash() {
  const raw = (location.hash || '#/pokedex').slice(1) || '/pokedex'
  const [path, qs] = raw.split('?')
  const segs = path.split('/').filter(Boolean)
  return { segs, query: new URLSearchParams(qs || '') }
}

function useRoute() {
  const [route, setRoute] = useState(parseHash)
  useEffect(() => {
    const onHash = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return route
}

export const go = (p) => {
  location.hash = p
  window.scrollTo({ top: 0 })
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
