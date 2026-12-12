import { chromium } from 'playwright'
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.html': 'text/html' }
const srv = http.createServer(async (q, r) => {
  const f = q.url === '/' ? '/index.html' : q.url.split('?')[0]
  try { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(await readFile('dist' + f)) } catch { r.writeHead(404); r.end() }
}).listen(4173)
const b = await chromium.launch(); const errs = []
const p = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage()
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/fonts|ERR_|Failed to load/.test(m.text()) && errs.push(m.text()))
for (const h of ['/', '/shop', '/categories', '/cart', '/login', '/register', '/about', '/admin']) {
  await p.goto('http://localhost:4173/#' + h); await p.waitForTimeout(400)
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  console.log(h, 'overflow:', overflow, 'text:', (await p.innerText('body')).slice(0, 60).replace(/\n/g, ' '))
}
await p.goto('http://localhost:4173/#/'); await p.screenshot({ path: '/tmp/claude-0/-home-claude/10f4d598-3f25-579a-a1c1-c2cf392f892f/scratchpad/home.png' })
console.log('errors:', errs)
await b.close(); srv.close()
