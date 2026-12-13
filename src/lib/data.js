import { useEffect, useState } from 'react'

export const BASE = import.meta.env.BASE_URL
export const asset = (p) => BASE + p

const cache = new Map()

export function loadJSON(path) {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(asset(path)).then((r) => {
        if (!r.ok) throw new Error(`${path}: ${r.status}`)
        return r.json()
      })
    )
  }
  return cache.get(path)
}

/** 按需加载 JSON，带内存缓存 */
export function useJSON(path) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    if (!path) {
      setData(null)
      return
    }
    let alive = true
    setError(null)
    loadJSON(path)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e))
    return () => {
      alive = false
    }
  }, [path])
  return { data, error }
}

export const spriteUrl = (id, shiny) => asset(shiny ? `sprites/shiny/${id}.png` : `sprites/${id}.png`)
