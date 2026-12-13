import { chromium } from 'playwright'
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.html': 'text/html' }
const srv = http.createServer(async (q, r) => { const f = q.url === '/' ? '/index.html' : q.url.split('?')[0]; try { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(await readFile('dist' + f)) } catch { r.writeHead(404); r.end() } }).listen(4177)
const s = { id: 1, launch_open: false, launch_title: 'x', launch_message: 'y', launch_sponsor: '', whatsapp: '', whatsapp_online: false, bkash: '01850058772', nagad: '', bank: '', event_open: true, event_title: 'ঈদ ইনডোর গেমস প্রতিযোগিতা', event_fee: 50, event_venue: '', event_note: 'ঈদের দিন ও পরের দিন।' }
const b = await chromium.launch(); const errs = []
const ctx = await b.newContext({ viewport: { width: 390, height: 800 } })
await ctx.route('**/rest/v1/**', r => { const u = r.request().url(); r.fulfill({ json: u.includes('pc_settings') ? [s] : [], headers: { 'access-control-allow-origin': '*' } }) })
const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message))
for (const h of ['/', '/shop', '/register']) { await p.goto('http://localhost:4177/#' + h); await p.waitForTimeout(600); console.log(h, '->', (await p.innerText('body')).replace(/\n+/g, ' | ').slice(0, 110)) }
console.log('errors:', errs); await b.close(); srv.close()
