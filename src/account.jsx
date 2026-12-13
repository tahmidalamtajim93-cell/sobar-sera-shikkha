import { useState } from 'react'
import { FiDownload } from 'react-icons/fi'
import { db, auth, storage } from './api'
import { useApp, useLoad, useAction, Load, Empty, Field, Badge, Table, go, money, date, label, primary, ghost, input, card } from './ui'

export async function download(p) {
  if (p.file_path.startsWith('/')) {  // free sample designs shipped with the site
    await db.insert('pc_downloads', { product_id: p.id })
    const a = Object.assign(document.createElement('a'), { href: p.file_path, download: p.name + '.' + p.file_path.split('.').pop() })
    document.body.appendChild(a); a.click(); a.remove()
    return
  }
  const url = await storage.signedUrl(p.file_path, p.name + '.' + p.file_path.split('.').pop())
  await db.insert('pc_downloads', { product_id: p.id })
  location.assign(url)
}

export function AuthPage({ mode }) {
  const { toast, user } = useApp()
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [busy, run] = useAction()
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const titles = { login: 'Log in', register: 'Create account', forgot: 'Reset password', reset: 'Choose a new password' }
  const submit = e => {
    e.preventDefault()
    run(async () => {
      if (mode === 'login') { await auth.login(f.email, f.password); go('/account') }
      if (mode === 'register') {
        if (await auth.register(f.email, f.password, f.name)) go('/account')
        else { toast('Check your email and open the confirmation link, then log in.'); go('/login') }
      }
      if (mode === 'forgot') { await auth.recover(f.email); toast('If that email is registered, a reset link has been sent.') }
      if (mode === 'reset') { await auth.setPassword(f.password); toast('Password changed'); go('/account') }
    })
  }
  if (mode === 'reset' && !user) return <div className="mx-auto max-w-md px-4 py-10"><Empty>Open the reset link from your email to continue.</Empty></div>
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <form onSubmit={submit} className={card + ' space-y-4 p-6'}>
        <h1 className="text-2xl font-extrabold text-navy">{titles[mode]}</h1>
        {mode === 'register' && <Field label="Full name"><input className={input} required maxLength={80} autoComplete="name" value={f.name} onChange={set('name')} /></Field>}
        {mode !== 'reset' && <Field label="Email"><input className={input} type="email" required autoComplete="email" value={f.email} onChange={set('email')} /></Field>}
        {mode !== 'forgot' && <Field label="Password"><input className={input} type="password" required minLength={mode === 'login' ? 1 : 8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={set('password')} /></Field>}
        <button disabled={busy} className={primary + ' w-full'}>{busy ? 'Please wait…' : titles[mode]}</button>
        <p className="flex justify-between text-sm">
          {mode === 'login' ? <><a className="text-electric" href="#/forgot">Forgot password?</a><a className="text-electric" href="#/register">Register</a></> : <a className="text-electric" href="#/login">Back to log in</a>}
        </p>
      </form>
    </div>
  )
}

export function Account({ tab }) {
  const { user, ready } = useApp()
  if (!ready) return null
  if (!user) return <AuthPage mode="login" />
  const tabs = [['account', 'Dashboard'], ['orders', 'My orders'], ['downloads', 'My downloads'], ['settings', 'Settings']]
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-navy">Hello, {user.full_name || user.email}</h1>
      <nav className="my-4 flex gap-2 overflow-x-auto">{tabs.map(([k, l]) => <a key={k} href={'#/' + k} className={(tab === k ? primary : ghost) + ' whitespace-nowrap'}>{l}</a>)}
        <button className={ghost} onClick={() => auth.logout().then(() => go('/'))}>Log out</button></nav>
      {tab === 'account' && <Overview />}{tab === 'orders' && <Orders />}{tab === 'downloads' && <Downloads />}{tab === 'settings' && <Settings />}
    </div>
  )
}

const myOrders = id => db.list('pc_orders', `select=*,pc_order_items(*)&user_id=eq.${id}&order=created_at.desc`)
const OrderTable = ({ orders }) => <Table head={['Order', 'Date', 'Items', 'Total', 'Status', '']} empty="No orders yet."
  rows={orders.map(o => ['#' + o.order_no, date(o.created_at), o.pc_order_items.length, money(o.total), <Badge s={o.status} />, <a className="font-semibold text-electric" href={'#/order/' + o.id}>Open</a>])} />

function Overview() {
  const { user } = useApp()
  const q = useLoad(() => myOrders(user.id))
  return <Load q={q}>{o => <>
    <div className="mb-4 grid grid-cols-3 gap-3">{[['Orders', o.length], ['Awaiting', o.filter(x => ['pending', 'awaiting_payment'].includes(x.status)).length], ['Completed', o.filter(x => x.status === 'completed').length]].map(([k, v]) => <div key={k} className={card + ' p-4'}><p className="text-xs text-slate-500">{k}</p><p className="text-2xl font-extrabold text-navy">{v}</p></div>)}</div>
    <OrderTable orders={o.slice(0, 5)} /></>}</Load>
}
function Orders() {
  const { user } = useApp()
  const q = useLoad(() => myOrders(user.id))
  return <Load q={q}>{o => <OrderTable orders={o} />}</Load>
}
function Downloads() {
  const { user } = useApp()
  const [busy, run] = useAction()
  const q = useLoad(async () => {
    const [orders, history] = await Promise.all([
      db.list('pc_orders', `select=pc_order_items(pc_products(*))&user_id=eq.${user.id}&status=in.(paid,processing,completed)`),
      db.list('pc_downloads', `select=*,pc_products(name)&user_id=eq.${user.id}&order=created_at.desc&limit=50`)])
    const items = [...new Map(orders.flatMap(o => o.pc_order_items.map(i => i.pc_products)).filter(Boolean).map(p => [p.id, p])).values()]
    return { items, history }
  })
  return <Load q={q}>{({ items, history }) => <>
    <Table head={['Design', 'Format', '']} empty="Purchased designs appear here after your payment is approved."
      rows={items.map(p => [p.name, p.file_format, p.file_path ? <button disabled={busy} className={primary} onClick={() => run(async () => { await download(p); q.reload() })}><FiDownload /> Download</button> : 'File not uploaded yet'])} />
    <h2 className="mb-2 mt-6 font-bold text-navy">Download history</h2>
    <Table head={['Design', 'Date']} empty="No downloads yet." rows={history.map(h => [h.pc_products?.name, date(h.created_at)])} />
  </>}</Load>
}
export function Settings() {
  const { user, refreshUser } = useApp()
  const [name, setName] = useState(user.full_name), [phone, setPhone] = useState(user.phone), [pw, setPw] = useState('')
  const [busy, run] = useAction()
  return <div className="grid gap-4 md:grid-cols-2">
    <form className={card + ' space-y-3 p-5'} onSubmit={e => { e.preventDefault(); run(async () => { await db.update('pc_profiles', 'id=eq.' + user.id, { full_name: name, phone }); await refreshUser() }, 'Profile saved') }}>
      <p className="font-bold text-navy">Profile</p>
      <p className="text-sm text-slate-500">{user.email}</p>
      <Field label="Full name"><input className={input} value={name} maxLength={80} onChange={e => setName(e.target.value)} /></Field>
      <Field label="Phone"><input className={input} value={phone} maxLength={20} onChange={e => setPhone(e.target.value)} /></Field>
      <button disabled={busy} className={primary}>Save profile</button>
    </form>
    <form className={card + ' space-y-3 p-5'} onSubmit={e => { e.preventDefault(); run(async () => { await auth.setPassword(pw); setPw('') }, 'Password changed') }}>
      <p className="font-bold text-navy">Change password</p>
      <Field label="New password"><input className={input} type="password" required minLength={8} autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></Field>
      <button disabled={busy} className={primary}>Update password</button>
    </form>
  </div>
}

export function OrderPage({ id }) {
  const { user, ready } = useApp()
  const q = useLoad(async () => {
    const [[order], [settings]] = await Promise.all([db.list('pc_orders', `select=*,pc_order_items(*),pc_payments(*)&id=eq.${id}`), db.list('pc_settings')])
    return { order, settings: settings || {} }
  }, [id, user?.id])
  const [method, setMethod] = useState('bkash'), [trx, setTrx] = useState(''), [sender, setSender] = useState('')
  const [busy, run] = useAction()
  if (!ready) return null
  if (!user) return <AuthPage mode="login" />
  return <div className="mx-auto max-w-2xl space-y-4 px-4 py-8"><Load q={q}>{({ order: o, settings: s }) => {
    if (!o) return <Empty>Order not found.</Empty>
    const pay = [...o.pc_payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
    const methods = [['bkash', 'bKash', s.bkash], ['nagad', 'Nagad', s.nagad], ['bank', 'Bank transfer', s.bank]].filter(m => m[2])
    const chosen = methods.find(m => m[0] === method) || methods[0]
    return <>
      <div className={card + ' p-5'}>
        <div className="flex items-center justify-between"><h1 className="text-xl font-extrabold text-navy">Order #{o.order_no}</h1><Badge s={o.status} /></div>
        <p className="text-xs text-slate-500">{date(o.created_at)}</p>
        <div className="my-4 divide-y divide-slate-100 text-sm">{o.pc_order_items.map(i => <p key={i.id} className="flex justify-between gap-3 py-2"><a href={'#/product/' + i.product_id}>{i.name}</a><span>{money(i.unit_price)}</span></p>)}</div>
        {Number(o.discount) > 0 && <p className="flex justify-between text-sm text-emerald-700"><span>Coupon {o.coupon_code}</span><span>-{money(o.discount)}</span></p>}
        <p className="flex justify-between font-extrabold text-navy"><span>Total</span><span>{money(o.total)}</span></p>
      </div>
      {pay && <div className={card + ' p-5 text-sm'}><p className="font-bold text-navy">Payment: <Badge s={pay.status} /></p><p>{label(pay.method)} · Transaction {pay.trx_id}</p>{pay.note && <p className="text-slate-600">Note: {pay.note}</p>}</div>}
      {o.status === 'pending' && (chosen ? <form className={card + ' space-y-3 p-5'} onSubmit={e => { e.preventDefault(); run(async () => { await db.rpc('pc_submit_payment', { p_order: o.id, p_method: chosen[0], p_trx: trx, p_sender: sender }); q.reload() }, 'Payment submitted for verification') }}>
        <p className="font-bold text-navy">Pay {money(o.total)}</p>
        <Field label="Method"><select className={input} value={chosen[0]} onChange={e => setMethod(e.target.value)}>{methods.map(m => <option key={m[0]} value={m[0]}>{m[1]}</option>)}</select></Field>
        <p className="whitespace-pre-line rounded-xl bg-slate-100 p-3 text-sm">Send the exact amount to:{'\n'}<b>{chosen[2]}</b></p>
        <Field label="Your number or account name"><input className={input} required maxLength={60} value={sender} onChange={e => setSender(e.target.value)} /></Field>
        <Field label="Transaction ID"><input className={input} required minLength={4} maxLength={60} value={trx} onChange={e => setTrx(e.target.value)} /></Field>
        <button disabled={busy} className={primary + ' w-full'}>Submit payment</button>
      </form> : <Empty>Payment details have not been set up yet. Please contact us before paying.</Empty>)}
      {o.status === 'awaiting_payment' && <Empty>We are checking your payment. Your downloads unlock after approval.</Empty>}
      {['paid', 'processing', 'completed'].includes(o.status) && <a href="#/downloads" className={primary + ' w-full'}><FiDownload /> Go to my downloads</a>}
    </>
  }}</Load></div>
}
