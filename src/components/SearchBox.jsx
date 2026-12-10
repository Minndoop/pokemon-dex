import { useEffect, useRef, useState } from 'react'
import { KanaInput } from './KanaInput'

const KEY = 'dex.kana.open'

export const readKanaOpen = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export const writeKanaOpen = (v) => {
  try {
    localStorage.setItem(KEY, v ? '1' : '0')
  } catch {
    /* 隐私模式下忽略 */
  }
}

/**
 * 带假名键盘的搜索框。玩日文版时打不出假名，点「あ」用五十音表拼词。
 * 展开状态会记住，下次直接出来。
 */
export function SearchBox({ value, onValue, placeholder, maxWidth = 460 }) {
  const [kana, setKana] = useState(readKanaOpen)
  const inputRef = useRef(null)
  const wrapRef = useRef(null)

  // 展开后把键盘底部带进视口，手机上免得还要自己往下滑
  useEffect(() => {
    if (kana) wrapRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [kana])

  const toggle = () => {
    const next = !kana
    setKana(next)
    writeKanaOpen(next)
    // 展开时收起系统键盘，否则两层键盘叠在一起
    if (next) inputRef.current?.blur()
  }

  return (
    <div ref={wrapRef} className={'sbox' + (kana ? ' wide' : '')} style={{ maxWidth: kana ? 'none' : maxWidth }}>
      <div className="search-box">
        <span style={{ color: 'var(--ink-3)' }}>⌕</span>
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => onValue(e.target.value)}
          onFocus={() => kana && setKana(false)}
          placeholder={placeholder}
          inputMode="search"
        />
        <button
          className={'kana-btn' + (kana ? ' on' : '')}
          onClick={toggle}
          title="假名输入：打不出日文时点这里"
        >
          あ
        </button>
      </div>
      {kana && (
        <KanaInput
          onInput={(ch) => onValue(value + ch)}
          onBackspace={() => onValue(value.slice(0, -1))}
          onClear={() => onValue('')}
        />
      )}
    </div>
  )
}
