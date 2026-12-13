import { useState } from 'react'
import { FiAward } from 'react-icons/fi'
import { db } from './api'
import { useApp, useLoad, useAction, Load, Empty, Field, Badge, Table, money, date, label, primary, ghost, danger, input, card } from './ui'

export const GAMES = { carrom: 'ক্যারম', ludo: 'লুডু', chess: 'দাবা' }
export const GROUPS = { kids: 'শিশু (১১ পর্যন্ত)', teen: 'কিশোর (১২–১৭)', adult: 'বড় (১৮+)' }
const groupOf = age => age === '' ? '' : Number(age) <= 11 ? 'kids' : Number(age) <= 17 ? 'teen' : 'adult'
const place = ['১ম', '২য়', '৩য়']

export function Event() {
  const { user, site } = useApp()
  const q = useLoad(async () => {
    const [board, mine, [s]] = await Promise.all([db.rpc('pc_leaderboard', {}), user ? db.list('pc_event_entries', `select=*&user_id=eq.${user.id}&order=created_at.desc`) : [], db.list('pc_settings')])
    return { board, mine, s }
  }, [user?.id])
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="relative overflow-hidden rounded-3xl bg-navy p-6 text-white sm:p-10">
        <div className="absolute -right-16 -top-16 size-64 rounded-full bg-electric/50 blur-3xl" />
        <div className="relative">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan">Eid Games</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{site.event_title}</h1>
          <p className="mt-3 whitespace-pre-line text-slate-200">{site.event_note}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">{Object.values(GAMES).map(g => <span key={g} className="rounded-full bg-white/10 px-3 py-1">{g}</span>)}</div>
        </div>
      </div>
      <Load q={q}>{({ board, mine, s }) => <>
        {site.event_open ? <Register s={s} user={user} reload={q.reload} /> : <Empty>নিবন্ধন এখনও শুরু হয়নি। শীঘ্রই এখানে নাম দেওয়া যাবে।</Empty>}
        {mine.length > 0 && <div><h2 className="mb-2 text-lg font-extrabold text-navy">আমার নিবন্ধন</h2>
          <Table head={['নাম', 'গ্রুপ', 'খেলা', 'অবস্থা', 'স্থান']} rows={mine.map(e => [e.name, GROUPS[e.age_group], e.games.map(g => GAMES[g]).join(', '), <Badge s={e.status} />,
            e.status === 'approved' ? (s.event_venue || 'স্থান শীঘ্রই জানানো হবে') : e.status === 'rejected' ? (e.note || 'পেমেন্ট যাচাই হয়নি') : 'যাচাই চলছে'])} /></div>}
        <Board board={board} />
      </>}</Load>
    </div>
  )
}

function Register({ s, user, reload }) {
  const { toast } = useApp()
  const [f, setF] = useState({ name: '', phone: '', age: '', games: [], method: 'bkash', trx: '' })
  const [busy, run] = useAction()
  const methods = [['bkash', 'bKash', s.bkash], ['nagad', 'Nagad', s.nagad], ['bank', 'Bank transfer', s.bank]].filter(m => m[2])
  const chosen = methods.find(m => m[0] === f.method) || methods[0]
  const toggle = g => setF({ ...f, games: f.games.includes(g) ? f.games.filter(x => x !== g) : [...f.games, g] })
  if (!user) return <div className={card + ' p-5 text-center'}><p className="mb-3 text-sm">নাম দিতে আগে লগইন বা রেজিস্টার করুন।</p><a href="#/login" className={primary}>Log in</a> <a href="#/register" className={ghost}>Register</a></div>
  if (!chosen) return <Empty>পেমেন্টের তথ্য এখনও দেওয়া হয়নি। অনুগ্রহ করে আয়োজকের সাথে যোগাযোগ করুন।</Empty>
  const submit = e => {
    e.preventDefault()
    if (!f.games.length) return toast('অন্তত একটি খেলা বেছে নিন।', true)
    run(async () => { await db.rpc('pc_event_register', { p_name: f.name, p_phone: f.phone, p_age: Number(f.age), p_games: f.games, p_method: chosen[0], p_trx: f.trx }); setF({ name: '', phone: '', age: '', games: [], method: chosen[0], trx: '' }); reload() }, 'নিবন্ধন জমা হয়েছে। পেমেন্ট যাচাইয়ের পর নিশ্চিত হবে।')
  }
  return (
    <form onSubmit={submit} className={card + ' space-y-3 p-5'}>
      <h2 className="text-lg font-extrabold text-navy">নিবন্ধন ফর্ম</h2>
      <p className="rounded-xl bg-slate-100 p-3 text-sm">ফি <b>{money(s.event_fee)}</b>। এক ফি-তে সব খেলায় অংশ নেওয়া যাবে।</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="প্রতিযোগীর নাম"><input className={input} required minLength={2} maxLength={80} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="মোবাইল নম্বর"><input className={input} required type="tel" inputMode="tel" minLength={6} maxLength={20} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="বয়স"><input className={input} required type="number" inputMode="numeric" min="3" max="100" value={f.age} onChange={e => setF({ ...f, age: e.target.value })} /></Field>
        <div className="flex items-end pb-2 text-sm text-slate-600">{f.age !== '' && <>গ্রুপ: <b className="ml-1 text-navy">{GROUPS[groupOf(f.age)]}</b></>}</div>
      </div>
      <div><p className="mb-1 text-xs font-semibold text-slate-600">খেলা (একাধিক বেছে নেওয়া যায়)</p>
        <div className="flex flex-wrap gap-2">{Object.entries(GAMES).map(([k, v]) => <label key={k} className={'flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ' + (f.games.includes(k) ? 'border-electric bg-electric/10 text-electric' : 'border-slate-300')}><input type="checkbox" className="size-4 accent-electric" checked={f.games.includes(k)} onChange={() => toggle(k)} />{v}</label>)}</div></div>
      <Field label="পেমেন্ট মাধ্যম"><select className={input} value={chosen[0]} onChange={e => setF({ ...f, method: e.target.value })}>{methods.map(m => <option key={m[0]} value={m[0]}>{m[1]}</option>)}</select></Field>
      <p className="whitespace-pre-line rounded-xl bg-slate-100 p-3 text-sm">{money(s.event_fee)} পাঠান এই নম্বরে:{'\n'}<b>{chosen[2]}</b></p>
      <Field label="ট্রানজেকশন আইডি"><input className={input} required minLength={4} maxLength={60} value={f.trx} onChange={e => setF({ ...f, trx: e.target.value })} /></Field>
      <button disabled={busy} className={primary + ' w-full'}>{busy ? 'জমা হচ্ছে…' : 'নিবন্ধন জমা দিন'}</button>
    </form>
  )
}

function Board({ board }) {
  const [game, setGame] = useState('carrom'), [group, setGroup] = useState('')
  const rows = board.filter(r => r.game === game && (!group || r.age_group === group)).sort((a, b) => b.points - a.points)
  let rank = 0, prev = null
  const ranked = rows.map((r, i) => { if (r.points !== prev) { rank = i + 1; prev = r.points } return { ...r, rank } })
  return (
    <div>
      <h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold text-navy"><FiAward className="text-electric" /> র‍্যাঙ্কিং</h2>
      <div className="mb-3 flex flex-wrap gap-2">{Object.entries(GAMES).map(([k, v]) => <button key={k} className={game === k ? primary : ghost} onClick={() => setGame(k)}>{v}</button>)}
        <select aria-label="গ্রুপ" className={input + ' !w-auto'} value={group} onChange={e => setGroup(e.target.value)}><option value="">সব গ্রুপ</option>{Object.entries(GROUPS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      <Table head={['স্থান', 'নাম', 'গ্রুপ', 'পয়েন্ট']} empty="এখনও কোনো ফলাফল নেই।" rows={ranked.map(r => [r.rank <= 3 ? <b className="text-electric">{place[r.rank - 1]}</b> : r.rank, r.name, GROUPS[r.age_group], r.points])} />
    </div>
  )
}

export function EventAdmin() {
  const { confirm, refreshSite } = useApp()
  const q = useLoad(async () => {
    const [entries, [s]] = await Promise.all([db.list('pc_event_entries', 'select=*,pc_event_scores(*)&order=created_at.desc&limit=2000'), db.list('pc_settings')])
    return { entries, s }
  })
  const [busy, run] = useAction()
  const review = async (e, ok) => {
    if (!await confirm(ok ? `${e.name}-এর ${money(e.amount)} (${label(e.method)}, ${e.trx_id}) আপনার অ্যাকাউন্টে এসেছে কি দেখে নিয়েছেন? অনুমোদন করবেন?` : `${e.trx_id} বাতিল করবেন?`)) return
    run(async () => { await db.rpc('pc_event_review', { p_entry: e.id, p_approve: ok, p_note: ok ? '' : 'ট্রানজেকশন যাচাই করা যায়নি।' }); q.reload() }, ok ? 'অনুমোদিত' : 'বাতিল')
  }
  return <Load q={q}>{({ entries, s }) => <>
    <EventSettings s={s} refreshSite={refreshSite} />
    <p className="font-bold text-navy">নিবন্ধন ({entries.length})</p>
    <Table head={['প্রতিযোগী', 'গ্রুপ', 'খেলা', 'পেমেন্ট', 'অবস্থা', 'কাজ']} empty="এখনও কেউ নিবন্ধন করেনি."
      rows={entries.map(e => [<div>{e.name}<p className="text-xs text-slate-500">{e.phone} · {e.age} বছর</p></div>, GROUPS[e.age_group], e.games.map(g => GAMES[g]).join(', '),
        <div>{money(e.amount)} · {label(e.method)}<p className="text-xs text-slate-500">{e.trx_id}</p></div>, <Badge s={e.status} />,
        e.status === 'submitted' ? <div className="flex gap-2"><button disabled={busy} className={primary} onClick={() => review(e, true)}>Approve</button><button disabled={busy} className={danger} onClick={() => review(e, false)}>Reject</button></div> : date(e.updated_at)])} />
    <p className="font-bold text-navy">পয়েন্ট দিন (শুধু অনুমোদিত প্রতিযোগী)</p>
    <Table head={['প্রতিযোগী', 'পয়েন্ট']} empty="অনুমোদিত প্রতিযোগী নেই."
      rows={entries.filter(e => e.status === 'approved').map(e => [<div>{e.name}<p className="text-xs text-slate-500">{GROUPS[e.age_group]}</p></div>,
        <div className="flex flex-wrap gap-3">{e.games.map(g => <Score key={g} entry={e} game={g} current={e.pc_event_scores.find(x => x.game === g)?.points} reload={q.reload} />)}</div>])} />
  </>}</Load>
}

function Score({ entry, game, current, reload }) {
  const [v, setV] = useState(current ?? '')
  const [busy, run] = useAction()
  return <form className="flex items-center gap-1" onSubmit={e => { e.preventDefault(); run(async () => { await (v === '' ? db.remove('pc_event_scores', `entry_id=eq.${entry.id}&game=eq.${game}`) : db.upsert('pc_event_scores', { entry_id: entry.id, game, points: Number(v) }, 'entry_id,game')); reload() }, 'সংরক্ষিত') }}>
    <span className="w-12 text-xs">{GAMES[game]}</span><input aria-label={`${entry.name} ${GAMES[game]} পয়েন্ট`} className={input + ' !w-20'} type="number" min="0" value={v} onChange={e => setV(e.target.value)} /><button disabled={busy} className={ghost + ' !px-3 !py-2'}>Save</button></form>
}

function EventSettings({ s, refreshSite }) {
  const [f, setF] = useState(s)
  const [busy, run] = useAction()
  const set = k => e => setF({ ...f, [k]: e.target.value })
  return <form className={card + ' space-y-3 p-5'} onSubmit={e => { e.preventDefault(); run(async () => { await db.update('pc_settings', 'id=eq.1', { event_open: f.event_open, event_title: f.event_title, event_fee: Number(f.event_fee), event_venue: f.event_venue, event_note: f.event_note }); await refreshSite() }, 'সংরক্ষিত') }}>
    <label className="flex items-center gap-2 text-sm font-semibold text-navy"><input type="checkbox" className="size-5 accent-electric" checked={f.event_open} onChange={e => setF({ ...f, event_open: e.target.checked })} />নিবন্ধন চালু আছে</label>
    <Field label="শিরোনাম"><input className={input} value={f.event_title} onChange={set('event_title')} /></Field>
    <Field label="ফি (৳)"><input className={input} type="number" min="1" step="0.01" value={f.event_fee} onChange={set('event_fee')} /></Field>
    <Field label="আয়োজনের ঠিকানা (শুধু অনুমোদিত প্রতিযোগী দেখবে)"><input className={input} value={f.event_venue} onChange={set('event_venue')} /></Field>
    <Field label="বিবরণ (সবাই দেখবে)"><textarea className={input} rows={3} value={f.event_note} onChange={set('event_note')} /></Field>
    <button disabled={busy} className={primary}>Save</button>
  </form>
}
