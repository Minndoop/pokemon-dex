import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store'
import { pick } from '../lib/format'
import { go } from '../App'

const ICO = { item: '◈', tm: '✦', pokemon: '◉', npc: '☻', tip: '※', place: '⌂', tmhm: '✦' }

const GUIDE_GAMES = ['firered-leafgreen', 'emerald', 'ruby-sapphire']

export function GuideView({ anchor }) {
  const { guide, game, games, selectGame, meta } = useStore()
  const [activeId, setActiveId] = useState(anchor || '')
  const sections = guide?.sections || []
  const refs = useRef({})

  // 分组
  const groups = useMemo(() => {
    const out = []
    for (const s of sections) {
      const g = pick(s.group) || '正文'
      let last = out[out.length - 1]
      if (!last || last.name !== g) {
        last = { name: g, items: [] }
        out.push(last)
      }
      last.items.push(s)
    }
    return out
  }, [sections])

  useEffect(() => {
    if (!anchor || !sections.length) return
    const t = setTimeout(() => {
      const el = document.getElementById('sec-' + anchor)
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 76
        window.scrollTo({ top: y, behavior: 'smooth' })
        setActiveId(anchor)
      }
    }, 60)
    return () => clearTimeout(t)
  }, [anchor, sections.length])

  useEffect(() => {
    const onScroll = () => {
      let cur = sections[0]?.id
      for (const s of sections) {
        const el = document.getElementById('sec-' + s.id)
        if (el && el.getBoundingClientRect().top < 120) cur = s.id
      }
      setActiveId(cur)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [sections])

  if (!guide) {
    return (
      <>
        <h1 className="page-title">攻略</h1>
        <p className="page-sub">逐地点整理：道具 / NPC 赠予 / 宝可梦获取 / 提示</p>
        <div className="card" style={{ padding: '22px 24px' }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
            {pick(game?.name)} 的攻略还没有整理
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--ink-2)', lineHeight: 1.7 }}>
            图鉴、招式、道具、进化、遭遇这些「数据类」内容全世代都已可用；但「谁在哪给你什么道具」这类
            <b>攻略类</b>内容必须逐条人工整理，目前完成了第三世代的火红／叶绿、绿宝石、红宝石／蓝宝石。
          </div>
          <div className="row" style={{ marginTop: 16 }}>
            {GUIDE_GAMES.map((k) => {
              const g = games.find((x) => x.key === k)
              if (!g) return null
              return (
                <button
                  key={k}
                  className="chip on"
                  onClick={() => {
                    selectGame(k)
                    go('/guide')
                  }}
                >
                  查看 {pick(g.name)} 攻略
                </button>
              )
            })}
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <h1 className="page-title">攻略 · {pick(game?.name)}</h1>
      <p className="page-sub">
        {pick(game?.name, 'ja')} · {pick(game?.name, 'en')} ｜ {sections.length} 个地点
        {guide.updated ? ` ｜ 整理于 ${guide.updated}` : ''}
      </p>

      {guide.note && <div className="note">{guide.note}</div>}

      <div className="guide-layout">
        <nav className="guide-toc">
          {groups.map((g) => (
            <div key={g.name}>
              <div className="grp">{g.name}</div>
              {g.items.map((s) => (
                <a
                  key={s.id}
                  href={'#sec-' + s.id}
                  className={activeId === s.id ? 'on' : ''}
                  onClick={(e) => {
                    e.preventDefault()
                    const el = document.getElementById('sec-' + s.id)
                    if (el) {
                      const y = el.getBoundingClientRect().top + window.scrollY - 76
                      window.scrollTo({ top: y, behavior: 'smooth' })
                      setActiveId(s.id)
                    }
                  }}
                >
                  {pick(s.title)}
                </a>
              ))}
            </div>
          ))}
        </nav>

        <div>
          {sections.map((s) => (
            <section className="card guide-sec" id={'sec-' + s.id} key={s.id} ref={(el) => (refs.current[s.id] = el)}>
              <h3>
                {pick(s.title)}
                <span className="alt">
                  {pick(s.title, 'ja')} · {pick(s.title, 'en')}
                </span>
              </h3>
              {s.desc && (
                <div style={{ fontSize: 12.5, color: 'var(--ink-2)', marginTop: 6, lineHeight: 1.6 }}>
                  {s.desc}
                </div>
              )}
              <div className="guide-entries">
                {(s.entries || []).map((e, i) => (
                  <div className={'entry' + (e.type === 'tip' ? ' tip' : '')} key={i}>
                    <span className="ico">{ICO[e.type] || '·'}</span>
                    <div>
                      {e.name ? (
                        <div className="title">
                          {pick(e.name)}
                          <span className="alt">
                            {[pick(e.name, 'ja'), pick(e.name, 'en')].filter(Boolean).join(' · ')}
                          </span>
                          {e.qty ? <span className="qty">×{e.qty}</span> : null}
                        </div>
                      ) : null}
                      <div className="how">{e.how}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}

          <div className="note">
            攻略内容为人工整理，与百科逐条核对中；如发现错漏，直接告诉我改。道具详情可到「道具」页按名称搜索。
          </div>
        </div>
      </div>
    </>
  )
}
