import { chromium } from 'playwright'
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.html': 'text/html' }
const srv = http.createServer(async (q, r) => {
  const f = q.url === '/' ? '/index.html' : q.url.split('?')[0]
  try { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(await readFile('dist' + f)) } catch { r.writeHead(404); r.end() }
}).listen(4176)
const settings = { id: 1, launch_open: true, launch_title: 'x', launch_message: 'y', launch_sponsor: '', whatsapp: '', whatsapp_online: false, bkash: '01850058772', nagad: '', bank: '', event_open: true, event_title: 'ঈদ ইনডোর গেমস প্রতিযোগিতা', event_fee: 50, event_venue: 'Test', event_note: 'ঈদের দিন ও পরের দিন। Sponsored by Barakah Sports And Welfare' }
const board = [['Rahim', 'kids', 'carrom', 42], ['Karim', 'adult', 'carrom', 60], ['Salma', 'teen', 'carrom', 60], ['Anu', 'teen', 'carrom', 10], ['Jon', 'adult', 'ludo', 5]].map(([name, age_group, game, points]) => ({ name, age_group, game, points }))
const b = await chromium.launch(); const errs = []
const ctx = await b.newContext({ viewport: { width: 390, height: 800 } })
const cors = { 'access-control-allow-origin': '*' }
await ctx.route('**/rest/v1/**', r => { const u = r.request().url(); r.fulfill({ json: u.includes('pc_settings') ? [settings] : u.includes('pc_leaderboard') ? board : [], headers: cors }) })
const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message))
await p.goto('http://localhost:4176/#/event'); await p.waitForTimeout(800)
const txt = (await p.innerText('body')).replace(/\n+/g, ' | ')
console.log('has title:', txt.includes('ঈদ ইনডোর গেমস প্রতিযোগিতা'), '| login prompt:', txt.includes('লগইন'), '| ranking:', txt.includes('র‍্যাঙ্কিং'))
const rows = await p.$$eval('tbody tr', trs => trs.map(t => t.innerText.replace(/\s+/g, ' ')))
console.log(rows)
await p.screenshot({ path: '/tmp/claude-0/-home-claude/10f4d598-3f25-579a-a1c1-c2cf392f892f/scratchpad/event.png', fullPage: true })
console.log('errors:', errs)
await b.close(); srv.close()
