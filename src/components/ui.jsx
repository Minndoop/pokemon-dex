import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { spriteUrl } from '../lib/data'
import { pick, TYPE_COLORS, LANGS, LANG_LABEL, altNames } from '../lib/format'

/** 主显示语言开关：中 / 日 / 英，切换后全站名称顺序一起变 */
export function LangSwitch({ compact }) {
  const { lang, selectLang } = useStore()
  return (
    <div className={'lang-switch' + (compact ? ' compact' : '')} role="group" aria-label="主显示语言">
      {LANGS.map((l) => (
        <button
          key={l}
          className={lang === l ? 'on' : ''}
          onClick={() => selectLang(l)}
          title={l === 'zh' ? '以中文为主' : l === 'ja' ? '以日文为主' : '以英文为主'}
        >
          {LANG_LABEL[l]}
        </button>
      ))}
    </div>
  )
}

export function TypeChip({ id, small }) {
  const { meta } = useStore()
  const name = pick(meta?.types?.[id])
  return (
    <span
      className="type-chip"
      style={{
        background: TYPE_COLORS[id] || '#888',
        fontSize: small ? 10 : undefined,
        padding: small ? '1px 6px' : undefined,
      }}
    >
      {name}
    </span>
  )
}

export function TriName({ name, cls = '' }) {
  return (
    <span className={'tri ' + cls}>
      <span className="l1">{pick(name)}</span>
      <span className="l2">{altNames(name).join(' · ')}</span>
    </span>
  )
}

export function Sprite({ id, className = 'sprite', size, shiny = false }) {
  const [shinyBroken, setShinyBroken] = useState(false)
  useEffect(() => setShinyBroken(false), [id])
  const useShiny = shiny && !shinyBroken

  return (
    <img
      className={className}
      src={spriteUrl(id, useShiny)}
      alt=""
      loading="lazy"
      width={size}
      height={size}
      onError={(e) => {
        // 异色图缺失时退回普通配色；普通图也失败才隐藏
        if (useShiny) setShinyBroken(true)
        else e.currentTarget.style.visibility = 'hidden'
      }}
    />
  )
}

export function Loading({ text = '载入中…' }) {
  return (
    <div className="loading">
      <div className="spin" />
      <div>{text}</div>
    </div>
  )
}
