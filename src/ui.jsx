import { createContext, useContext, useEffect, useState, useCallback } from 'react'

export const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)
export const go = path => { location.hash = '#' + path }
export const money = n => '৳' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })
export const date = d => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : ''
export const priceOf = p => p.is_free ? 0 : Number(p.discount_price ?? p.price)
export const label = s => String(s || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

export const btn = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 cursor-pointer'
export const primary = btn + ' bg-electric text-white hover:bg-blue-700'
export const ghost = btn + ' border border-slate-300 bg-white text-navy hover:border-electric'
export const danger = btn + ' border border-red-200 bg-white text-red-600 hover:bg-red-50'
export const input = 'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-electric focus:ring-2 focus:ring-cyan/40'
export const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm'

export function useLoad(fn, deps = []) {
  const [s, set] = useState({ loading: true })
  const [n, setN] = useState(0)
  useEffect(() => {
    let live = true
    set(x => ({ ...x, loading: true, error: null }))
    fn().then(data => live && set({ data }), e => live && set({ error: e.message }))
    return () => { live = false }
  }, [...deps, n])
  return { ...s, reload: useCallback(() => setN(x => x + 1), []) }
}

export const Spinner = () => <div role="status" aria-label="Loading" className="flex justify-center p-10"><div className="size-8 animate-spin rounded-full border-4 border-slate-200 border-t-electric" /></div>
export const Empty = ({ children }) => <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-10 text-center text-sm text-slate-500">{children}</div>
export function Load({ q, children }) {
  if (q.error) return <Empty><p className="mb-3 text-red-600">{q.error}</p><button className={ghost} onClick={q.reload}>Try again</button></Empty>
  if (q.data === undefined) return <Spinner />
  return children(q.data)
}

export const Field = ({ label: l, children }) => <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-600">{l}</span>{children}</label>

const tones = { completed: 'green', paid: 'green', approved: 'green', active: 'green', processing: 'blue', awaiting_payment: 'amber', submitted: 'amber', pending: 'amber', draft: 'slate', archived: 'slate', cancelled: 'red', rejected: 'red', refunded: 'red' }
const toneCls = { green: 'bg-emerald-100 text-emerald-800', blue: 'bg-blue-100 text-blue-800', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700', slate: 'bg-slate-100 text-slate-600' }
export const Badge = ({ s }) => <span className={'inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ' + toneCls[tones[s] || 'slate']}>{label(s)}</span>

export const Logo = ({ light }) => (
  <a href="#/" className="flex items-center gap-2">
    <img src="/logo.svg" alt="" width="36" height="36" />
    <span className={'text-xl font-extrabold tracking-tight ' + (light ? 'text-white' : 'text-navy')}>Pixel<span className="text-electric">Craft</span></span>
  </a>
)

// Wraps an async action with busy state and success / error toasts.
export function useAction() {
  const { toast } = useApp()
  const [busy, setBusy] = useState(false)
  const run = async (fn, ok) => {
    setBusy(true)
    try { await fn(); ok && toast(ok); return true }
    catch (e) { toast(e.message, true); return false }
    finally { setBusy(false) }
  }
  return [busy, run]
}

export function Table({ head, rows, empty = 'No records yet.' }) {
  if (!rows.length) return <Empty>{empty}</Empty>
  return (
    <div className={card + ' overflow-x-auto'}>
      <table className="w-full min-w-max text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{head.map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="px-4 py-3 align-middle">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
