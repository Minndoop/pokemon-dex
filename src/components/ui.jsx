import { useStore } from '../store'
import { spriteUrl } from '../lib/data'
import { pick, TYPE_COLORS } from '../lib/format'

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
      <span className="l1">{name?.zh || name?.en || name?.ja}</span>
      <span className="l2">
        {name?.ja || '—'} · {name?.en || '—'}
      </span>
    </span>
  )
}

export function Sprite({ id, className = 'sprite', size }) {
  return (
    <img
      className={className}
      src={spriteUrl(id)}
      alt=""
      loading="lazy"
      width={size}
      height={size}
      onError={(e) => {
        e.currentTarget.style.visibility = 'hidden'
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
