// 把 240×160 原版城镇地图的坐标系，配准到 728×545 的高清标注版上
// 做法：用「陆地掩膜」做粗搜 + 精搜，求 X = sx*x + dx  Y = sy*y + dy
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const SRC_A = 'raw/maps/kanto-townmap-240.png'
const SRC_B = '/Users/zhudi/WorkBuddy/日常/searched-images/Kanto_Town_Map_FRLG_png_关都_城镇地_2026-12-13T09-49-05_1c1fb696_1.png'

const b64a = fs.readFileSync(SRC_A).toString('base64')
const b64b = fs.readFileSync(SRC_B).toString('base64')

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.goto('about:blank')

const out = await page.evaluate(async ({ b64a, b64b }) => {
  const load = (b64) =>
    new Promise((res, rej) => {
      const im = new Image()
      im.onload = () => res(im)
      im.onerror = rej
      im.src = 'data:image/png;base64,' + b64
    })

  const [ia, ib] = await Promise.all([load(b64a), load(b64b)])
  const draw = (im) => {
    const c = document.createElement('canvas')
    c.width = im.naturalWidth
    c.height = im.naturalHeight
    const x = c.getContext('2d')
    x.drawImage(im, 0, 0)
    return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data }
  }
  const A = draw(ia)
  const B = draw(ib)

  // 陆地掩膜：绿色占优
  const land = (img) => {
    const m = new Uint8Array(img.w * img.h)
    for (let j = 0; j < img.h; j++)
      for (let i = 0; i < img.w; i++) {
        const o = (j * img.w + i) * 4
        const r = img.d[o], g = img.d[o + 1], bl = img.d[o + 2]
        m[j * img.w + i] = g > r + 12 && g > bl + 12 ? 1 : 0
      }
    return m
  }
  const mA = land(A)
  const mB = land(B)

  const sample = (m, w, h, x, y) => {
    const xi = x | 0, yi = y | 0
    if (xi < 0 || yi < 0 || xi >= w - 1 || yi >= h - 1) return 0
    return m[yi * w + xi]
  }

  // 只在 B 里按 step 采样
  const score = (sx, sy, dx, dy, step) => {
    let hit = 0, tot = 0
    for (let Y = 0; Y < B.h; Y += step)
      for (let X = 0; X < B.w; X += step) {
        const bx = mB[Y * B.w + X]
        const ax = sample(mA, A.w, A.h, (X - dx) / sx, (Y - dy) / sy)
        if (bx || ax) { tot++; if (bx && ax) hit++ }
      }
    return tot ? hit / tot : 0
  }

  let best = null
  for (let sx = 3.30; sx <= 4.10; sx += 0.10)
    for (let sy = 3.50; sy <= 4.30; sy += 0.10)
      for (let dx = -100; dx <= 10; dx += 10)
        for (let dy = -100; dy <= 10; dy += 10) {
          const s = score(sx, sy, dx, dy, 12)
          if (!best || s > best.s) best = { s, sx, sy, dx, dy }
        }
  console.log('coarse1', JSON.stringify(best))

  let mid = best
  for (let sx = best.sx - 0.10; sx <= best.sx + 0.1001; sx += 0.025)
    for (let sy = best.sy - 0.10; sy <= best.sy + 0.1001; sy += 0.025)
      for (let dx = best.dx - 10; dx <= best.dx + 10.001; dx += 2)
        for (let dy = best.dy - 10; dy <= best.dy + 10.001; dy += 2) {
          const s = score(sx, sy, dx, dy, 5)
          if (s > mid.s) mid = { s, sx, sy, dx, dy }
        }
  console.log('mid', JSON.stringify(mid))

  let fine = mid
  for (let sx = mid.sx - 0.03; sx <= mid.sx + 0.0301; sx += 0.006)
    for (let sy = mid.sy - 0.03; sy <= mid.sy + 0.0301; sy += 0.006)
      for (let dx = mid.dx - 2; dx <= mid.dx + 2.001; dx += 0.5)
        for (let dy = mid.dy - 2; dy <= mid.dy + 2.001; dy += 0.5) {
          const s = score(sx, sy, dx, dy, 3)
          if (s > fine.s) fine = { s, sx, sy, dx, dy }
        }

  const exact = fine

  // 校验图：把 A 的陆地轮廓描到 B 上
  const c = document.createElement('canvas')
  c.width = B.w
  c.height = B.h
  const x = c.getContext('2d')
  x.drawImage(ib, 0, 0)
  x.strokeStyle = 'rgba(255,0,0,.55)'
  x.lineWidth = 1
  for (let j = 0; j < A.h - 1; j++)
    for (let i = 0; i < A.w - 1; i++) {
      const v = mA[j * A.w + i]
      if (!v) continue
      if (mA[j * A.w + i + 1] && mA[(j + 1) * A.w + i]) continue
      const X = exact.sx * i + exact.dx
      const Y = exact.sy * j + exact.dy
      x.strokeRect(X, Y, 1.2, 1.2)
    }

  return { A: { w: A.w, h: A.h }, B: { w: B.w, h: B.h }, best, fine, exact, overlay: c.toDataURL('image/png') }
}, { b64a, b64b })

fs.writeFileSync('/tmp/reg.png', Buffer.from(out.overlay.split(',')[1], 'base64'))
console.log('A', out.A, 'B', out.B)
console.log('exact ', out.exact)
fs.writeFileSync('/tmp/reg.json', JSON.stringify(out.exact))
await browser.close()
