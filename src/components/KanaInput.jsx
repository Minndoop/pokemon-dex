import { useState } from 'react'

/* 五十音表。每一项是 [假名, 罗马字]，null 表示留空占位以保持列对齐。 */

const ROWS_SEION = [
  [['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o']],
  [['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko']],
  [['さ', 'sa'], ['し', 'shi'], ['す', 'su'], ['せ', 'se'], ['そ', 'so']],
  [['た', 'ta'], ['ち', 'chi'], ['つ', 'tsu'], ['て', 'te'], ['と', 'to']],
  [['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no']],
  [['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu'], ['へ', 'he'], ['ほ', 'ho']],
  [['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo']],
  [['や', 'ya'], null, ['ゆ', 'yu'], null, ['よ', 'yo']],
  [['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro']],
  [['わ', 'wa'], null, null, null, ['を', 'wo']],
  [['ん', 'n'], ['ー', '-'], ['っ', 'xtu'], null, null],
]

const ROWS_DAKU = [
  [['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go']],
  [['ざ', 'za'], ['じ', 'ji'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo']],
  [['だ', 'da'], ['ぢ', 'di'], ['づ', 'du'], ['で', 'de'], ['ど', 'do']],
  [['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo']],
  [['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']],
]

const ROWS_YOON = [
  [['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo']],
  [['しゃ', 'sha'], ['しゅ', 'shu'], ['しょ', 'sho']],
  [['ちゃ', 'cha'], ['ちゅ', 'chu'], ['ちょ', 'cho']],
  [['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo']],
  [['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo']],
  [['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo']],
  [['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo']],
  [['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo']],
  [['じゃ', 'ja'], ['じゅ', 'ju'], ['じょ', 'jo']],
  [['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo']],
  [['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo']],
]

const TABS = [
  { key: 'seion', label: '清音' },
  { key: 'daku', label: '浊音' },
  { key: 'yoon', label: '拗音' },
]

/** 平假名 → 片假名（Unicode 偏移 0x60） */
const toKatakana = (s) => s.replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))

export function KanaInput({ onInput, onBackspace, onClear }) {
  const [tab, setTab] = useState('seion')
  const [kata, setKata] = useState(false)

  const rows = tab === 'seion' ? ROWS_SEION : tab === 'daku' ? ROWS_DAKU : ROWS_YOON
  const show = (s) => (kata ? toKatakana(s) : s)

  // 用 mousedown 拦截，避免点键盘时输入框失焦、系统键盘弹出来遮住这里
  const keep = (fn) => (e) => {
    e.preventDefault()
    fn()
  }

  return (
    <div className="kana">
      <div className="kana-head">
        <div className="kana-tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={'chip' + (tab === t.key ? ' on' : '')}
              onMouseDown={keep(() => setTab(t.key))}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="kana-tools">
          <button
            className={'chip' + (kata ? ' on' : '')}
            onMouseDown={keep(() => setKata(!kata))}
            title="切换到片假名"
          >
            {kata ? '片假名' : '平假名'}
          </button>
          <button className="kana-fn" onMouseDown={keep(onBackspace)} title="退格">
            ⌫
          </button>
          <button className="kana-fn" onMouseDown={keep(onClear)} title="清空">
            清空
          </button>
        </div>
      </div>

      <div className={'kana-grid' + (tab === 'yoon' ? ' yoon' : '')}>
        {rows.map((row, ri) =>
          row.map((cell, ci) =>
            cell ? (
              <button
                key={`${ri}-${ci}`}
                className="kana-key"
                onMouseDown={keep(() => onInput(show(cell[0])))}
              >
                <span>{show(cell[0])}</span>
                <small>{cell[1]}</small>
              </button>
            ) : (
              <span key={`${ri}-${ci}`} className="kana-key blank" />
            )
          )
        )}
      </div>
    </div>
  )
}
