import { useMemo, useState } from 'react'
import { JP_GROUPS } from '../lib/jpPhrases'
import { SearchBox } from './SearchBox'

const TOTAL = JP_GROUPS.reduce((n, g) => n + g.items.length, 0)

export function JpView() {
  const [q, setQ] = useState('')
  const kw = q.trim().toLowerCase()

  const groups = useMemo(() => {
    if (!kw) return JP_GROUPS
    return JP_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((it) =>
        [it.ja, it.zh, it.en, it.note].filter(Boolean).some((s) => s.toLowerCase().includes(kw))
      ),
    })).filter((g) => g.items.length)
  }, [kw])

  return (
    <>
      <h1 className="page-title">日文对照</h1>
      <p className="page-sub">
        玩日文版时卡在界面词上就来这里查 · 共 {TOTAL} 条 · 宝可梦／招式／道具名请到对应页面搜
      </p>

      <div className="row" style={{ marginBottom: 18 }}>
        <SearchBox value={q} onValue={setQ} placeholder="搜中文或日文，例如「麻痹」「たたかう」" />
      </div>

      {groups.length === 0 && <div className="empty">没有匹配的词</div>}

      {groups.map((g) => (
        <section className="jp-sec" key={g.key}>
          <div className="jp-head">
            <h2 className="jp-title">{g.title}</h2>
            <span className="jp-hint">{g.hint}</span>
          </div>
          <div className="jp-grid">
            {g.items.map((it) => (
              <div className="jp-row" key={it.ja}>
                <div className="jp-ja">{it.ja}</div>
                <div className="jp-zh">
                  {it.en && <span className="jp-en">{it.en}</span>}
                  {it.zh}
                  {it.note && <span className="jp-note">{it.note}</span>}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
