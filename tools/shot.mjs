// 用本机 Chrome 截图，做视觉校验
import puppeteer from 'puppeteer-core'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const base = process.argv[2] || 'http://localhost:4173'
const shots = JSON.parse(process.argv[3] || '[]')

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
})

const page = await browser.newPage()
page.on('console', (m) => {
  if (m.type() === 'error') console.log('[console.error]', m.text().slice(0, 300))
})
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)))

for (const s of shots) {
  await page.setViewport({ width: s.w || 1440, height: s.h || 1000, deviceScaleFactor: s.dpr || 1 })
  await page.goto(base + s.path, { waitUntil: 'networkidle2' })
  await new Promise((r) => setTimeout(r, s.wait || 900))
  if (s.click) {
    const el = await page.$(s.click)
    if (el) {
      await el.click()
      await new Promise((r) => setTimeout(r, 700))
    } else {
      console.log('[miss click]', s.click)
    }
  }
  if (s.js) {
    await page.evaluate(s.js)
    await new Promise((r) => setTimeout(r, 600))
  }
  if (s.scroll) {
    await page.evaluate((y) => window.scrollTo(0, y), s.scroll)
    await new Promise((r) => setTimeout(r, 500))
  }
  await page.screenshot({ path: s.out, fullPage: !!s.full })
  console.log('shot', s.out)
}

await browser.close()
