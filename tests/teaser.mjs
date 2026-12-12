import { chromium } from 'playwright'
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.html': 'text/html' }
const srv = http.createServer(async (q, r) => {
  const f = q.url === '/' ? '/index.html' : q.url.split('?')[0]
  try { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(await readFile('dist' + f)) } catch { r.writeHead(404); r.end() }
}).listen(4174)
const b = await chromium.launch()
for (const open of [false, true]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 } })
  await ctx.route('**/rest/v1/pc_settings*', r => r.fulfill({ json: [{ id: 1, launch_open: open, whatsapp: '01850058772', whatsapp_online: false, launch_title: 'শুভ উদ্বোধন', launch_message: 'পবিত্র রমজান মাসের ২৯ তারিখ রাত ১০টায় পবিত্র কুরআন শরীফ তেলাওয়াতের মাধ্যমে শুভ উদ্বোধন হবে।', launch_sponsor: 'Sponsored by Barakah Sports And Welfare', bkash: '', nagad: '', bank: '', about: '', email: '', phone: '' }], headers: { 'access-control-allow-origin': '*' } }))
  await ctx.route('**/rest/v1/**', r => r.request().url().includes('pc_settings') ? r.fallback() : r.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } }))
  const p = await ctx.newPage()
  for (const h of ['/', '/shop', '/cart', '/register', '/admin']) {
    await p.goto('http://localhost:4174/#' + h); await p.waitForTimeout(600)
    console.log('open=' + open, h, '->', (await p.innerText('body')).replace(/\n+/g, ' | ').slice(0, 90))
  }
  if (!open) { await p.goto('http://localhost:4174/#/'); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/claude-0/-home-claude/10f4d598-3f25-579a-a1c1-c2cf392f892f/scratchpad/teaser.png' }) }
}
await b.close(); srv.close()
