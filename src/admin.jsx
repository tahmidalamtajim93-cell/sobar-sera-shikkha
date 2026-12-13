import { useState } from 'react'
import { FiGrid, FiBox, FiTag, FiShoppingBag, FiUsers, FiCreditCard, FiPercent, FiGift, FiStar, FiBarChart2, FiSettings, FiUser, FiActivity, FiMenu, FiX, FiPlus, FiEdit2, FiTrash2, FiExternalLink, FiDownload, FiPrinter, FiLogOut, FiAward } from 'react-icons/fi'
import { db, auth, storage } from './api'
import { useApp, useLoad, useAction, Load, Empty, Field, Badge, Table, Logo, go, money, date, label, priceOf, primary, ghost, danger, input, card } from './ui'
import { Settings as Profile, download } from './account'
import { EventAdmin } from './event'

const NAV = [['dashboard', 'Dashboard', FiGrid], ['products', 'Products', FiBox], ['categories', 'Categories', FiTag], ['orders', 'Orders', FiShoppingBag], ['customers', 'Customers', FiUsers], ['payments', 'Payments', FiCreditCard], ['discounts', 'Discounts', FiPercent], ['coupons', 'Coupons', FiGift], ['reviews', 'Reviews', FiStar], ['event', 'Eid Games', FiAward], ['reports', 'Sales Reports', FiBarChart2], ['settings', 'Website Settings', FiSettings], ['profile', 'Admin Profile', FiUser], ['logs', 'Activity Logs', FiActivity]]
const SOLD = ['paid', 'processing', 'completed']
const STATUSES = ['pending', 'awaiting_payment', 'paid', 'processing', 'completed', 'cancelled', 'refunded']
const TYPES = ['Logo Design', 'Social Media Post', 'Facebook Cover', 'YouTube Thumbnail', 'Business Card', 'Flyer', 'Poster', 'Banner', 'Certificate', 'Brochure', 'Invitation Card', 'Presentation Template', 'CV Template', 'Other Digital Design']
const EXT = ['png', 'jpg', 'jpeg', 'pdf', 'svg', 'psd', 'ai', 'zip']
const slug = s => s.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-|-$/g, '')

export default function Admin({ section, arg }) {
  const { user, ready } = useApp()
  const [open, setOpen] = useState(false)
  if (!ready) return null
  if (!user) return <div className="min-h-screen bg-slate-50"><div className="flex justify-center pt-8"><Logo /></div><AdminLogin /></div>
  if (user.role !== 'admin') return <div className="p-6"><Empty>This area is for the PixelCraft admin only.<br /><a className="font-semibold text-electric" href="#/">Back to the shop</a></Empty></div>
  const page = NAV.find(n => n[0] === section) ? section : 'dashboard'
  const Page = { dashboard: Dashboard, products: arg ? ProductForm : Products, categories: Categories, orders: Orders, customers: Customers, payments: Payments, discounts: Discounts, coupons: Coupons, reviews: Reviews, event: EventAdmin, reports: Reports, settings: SiteSettings, profile: Profile, logs: Logs }[page]
  return (
    <div className="min-h-screen bg-slate-50 lg:pl-64">
      {open && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy transition-transform print:hidden lg:translate-x-0 ' + (open ? '' : '-translate-x-full')}>
        <div className="flex items-center justify-between p-4"><Logo light /><button aria-label="Close menu" className="text-white lg:hidden" onClick={() => setOpen(false)}><FiX size={22} /></button></div>
        <nav className="flex-1 overflow-y-auto px-3 pb-3">{NAV.map(([k, l, I]) => <a key={k} href={'#/admin/' + k} onClick={() => setOpen(false)} className={'mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ' + (page === k ? 'bg-electric text-white' : 'text-slate-300 hover:bg-white/10')}><I />{l}</a>)}</nav>
        <button className="flex items-center gap-3 border-t border-white/10 p-4 text-sm text-slate-300" onClick={() => auth.logout().then(() => go('/'))}><FiLogOut /> Log out</button>
      </aside>
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 print:hidden">
        <button aria-label="Open menu" className="lg:hidden" onClick={() => setOpen(true)}><FiMenu size={24} /></button>
        <h1 className="flex-1 text-lg font-extrabold text-navy">{NAV.find(n => n[0] === page)[1]}</h1>
        <a href="#/" className={ghost + ' !py-1.5'}><FiExternalLink /> View shop</a>
      </header>
      <main className="space-y-4 p-4 lg:p-6"><Page key={page + (arg || '')} arg={arg} /></main>
    </div>
  )
}

function AdminLogin() {
  const [email, setEmail] = useState(''), [pw, setPw] = useState('')
  const [busy, run] = useAction()
  return <form className={card + ' mx-auto my-6 max-w-sm space-y-4 p-6'} onSubmit={e => { e.preventDefault(); run(() => auth.login(email, pw)) }}>
    <h1 className="text-xl font-extrabold text-navy">Admin login</h1>
    <Field label="Email"><input className={input} type="email" required value={email} onChange={e => setEmail(e.target.value)} /></Field>
    <Field label="Password"><input className={input} type="password" required value={pw} onChange={e => setPw(e.target.value)} /></Field>
    <button disabled={busy} className={primary + ' w-full'}>Log in</button>
  </form>
}

const Stat = ({ k, v }) => <div className={card + ' p-4'}><p className="text-xs text-slate-500">{k}</p><p className="text-xl font-extrabold text-navy sm:text-2xl">{v}</p></div>

function Dashboard() {
  const q = useLoad(() => Promise.all([
    db.list('pc_orders', 'select=*,pc_profiles(full_name,email),pc_order_items(*)&order=created_at.desc&limit=5000'),
    db.list('pc_products', 'select=id,status'), db.list('pc_profiles', 'select=id&role=eq.customer'),
    db.list('pc_activity_logs', 'select=*&order=id.desc&limit=8')]))
  return <Load q={q}>{([orders, products, customers, logs]) => {
    const sold = orders.filter(o => SOLD.includes(o.status))
    const sum = a => a.reduce((s, o) => s + Number(o.total), 0)
    const key = d => { const x = new Date(d); return x.getFullYear() * 12 + x.getMonth() }
    const now = key(new Date())
    const months = [5, 4, 3, 2, 1, 0].map(i => ({ name: new Date(new Date().getFullYear(), new Date().getMonth() - i).toLocaleString('en', { month: 'short' }), value: sum(sold.filter(o => key(o.created_at) === now - i)) }))
    const max = Math.max(...months.map(m => m.value), 1)
    const units = {}
    sold.flatMap(o => o.pc_order_items).forEach(i => { units[i.product_id] ||= { name: i.name, n: 0, total: 0 }; units[i.product_id].n++; units[i.product_id].total += Number(i.unit_price) })
    const popular = Object.values(units).sort((a, b) => b.n - a.n).slice(0, 5)
    return <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat k="Total products" v={products.length} /><Stat k="Total customers" v={customers.length} />
        <Stat k="Total orders" v={orders.length} /><Stat k="Pending / awaiting" v={orders.filter(o => ['pending', 'awaiting_payment'].includes(o.status)).length} />
        <Stat k="Completed orders" v={orders.filter(o => o.status === 'completed').length} /><Stat k="Total sales" v={money(sum(sold))} />
        <Stat k="This month" v={money(months[5].value)} /><Stat k="Active products" v={products.filter(p => p.status === 'active').length} />
      </div>
      <div className="flex flex-wrap gap-2"><a className={primary} href="#/admin/products/new"><FiPlus /> Add product</a><a className={ghost} href="#/admin/payments">Verify payments</a><a className={ghost} href="#/admin/reports">Reports</a></div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className={card + ' p-4'}><p className="mb-3 font-bold text-navy">Sales, last 6 months</p>
          <div className="flex h-48 items-end gap-2">{months.map(m => <div key={m.name} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={m.name + ': ' + money(m.value)}>
            <span className="text-[10px] text-slate-500">{m.value ? money(m.value) : ''}</span>
            <div className="w-full rounded-t-lg bg-electric" style={{ height: (m.value / max) * 75 + '%' }} /><span className="text-xs text-slate-500">{m.name}</span></div>)}</div></div>
        <div className={card + ' p-4'}><p className="mb-3 font-bold text-navy">Popular products</p>
          {popular.length ? popular.map((p, i) => <p key={i} className="flex justify-between gap-2 border-b border-slate-100 py-2 text-sm"><span>{p.name}</span><span className="whitespace-nowrap font-semibold">{p.n} sold · {money(p.total)}</span></p>) : <p className="text-sm text-slate-500">No sales yet.</p>}</div>
      </div>
      <p className="font-bold text-navy">Recent orders</p>
      <Table head={['Order', 'Customer', 'Total', 'Status', 'Date']} empty="No orders yet." rows={orders.slice(0, 6).map(o => ['#' + o.order_no, o.pc_profiles?.full_name || o.pc_profiles?.email, money(o.total), <Badge s={o.status} />, date(o.created_at)])} />
      <p className="font-bold text-navy">Recent activity</p>
      <Table head={['When', 'Action', 'Details']} rows={logs.map(l => [new Date(l.created_at).toLocaleString(), label(l.action) + ' ' + l.entity.replace('pc_', ''), l.details])} />
    </>
  }}</Load>
}

function Products() {
  const q = useLoad(() => db.list('pc_products', 'select=*,pc_categories(name)&order=created_at.desc'))
  const [term, setTerm] = useState(''), [status, setStatus] = useState('')
  const [busy, run] = useAction()
  const { confirm } = useApp()
  const remove = async p => {
    if (!await confirm(`Delete "${p.name}"? This cannot be undone.`)) return
    run(async () => {
      const used = await db.list('pc_order_items', `select=id&product_id=eq.${p.id}&limit=1`)
      if (used.length) await db.update('pc_products', 'id=eq.' + p.id, { status: 'archived' })
      else {
        const images = await db.list('pc_product_images', 'select=url&product_id=eq.' + p.id)
        await db.remove('pc_products', 'id=eq.' + p.id)
        const previews = [p.cover_url, ...images.map(i => i.url)].filter(Boolean).map(u => u.split('/pc-previews/')[1])
        if (previews.length) await storage.remove('pc-previews', previews).catch(() => {})
        if (p.file_path) await storage.remove('pc-files', [p.file_path]).catch(() => {})
      }
      q.reload()
    }, 'Done. Products that were already sold are archived so buyers keep their files.')
  }
  return <>
    <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
      <input aria-label="Search products" className={input} placeholder="Search products…" value={term} onChange={e => setTerm(e.target.value)} />
      <select aria-label="Status" className={input} value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select>
      <a className={primary} href="#/admin/products/new"><FiPlus /> Add new product</a>
    </div>
    <Load q={q}>{list => <Table head={['Product', 'Category', 'Price', 'Status', 'Actions']} empty="No products yet. Tap “Add new product”."
      rows={list.filter(p => p.name.toLowerCase().includes(term.toLowerCase()) && (!status || p.status === status)).map(p => [
        <div className="flex items-center gap-3"><div className="size-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">{p.cover_url && <img src={p.cover_url} alt="" className="size-full object-cover" />}</div><div><p className="font-semibold text-navy">{p.name}</p><p className="text-xs text-slate-500">{p.file_format || 'No file'}{p.is_featured && ' · Featured'}{p.status !== 'active' && ' · Not visible in shop'}</p></div></div>,
        p.pc_categories?.name || '—', p.is_free ? 'Free' : money(priceOf(p)), <Badge s={p.status} />,
        <div className="flex gap-2"><a aria-label="Edit" className={ghost} href={'#/admin/products/' + p.id}><FiEdit2 /></a>{p.file_path && <button aria-label="Download file" className={ghost} disabled={busy} onClick={() => run(() => download(p))}><FiDownload /></button>}<button aria-label="Delete" className={danger} disabled={busy} onClick={() => remove(p)}><FiTrash2 /></button></div>])} />}</Load>
  </>
}

// Resizes a preview to max 1400px and optionally stamps a watermark, so originals are never public.
async function makePreview(file, mark) {
  const img = await createImageBitmap(file)
  const k = Math.min(1, 1400 / Math.max(img.width, img.height))
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) })
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height)
  if (mark) {
    const s = Math.max(16, c.width / 18)
    g.font = `800 ${s}px sans-serif`; g.fillStyle = 'rgba(255,255,255,.4)'; g.strokeStyle = 'rgba(0,0,0,.18)'
    g.rotate(-Math.PI / 7)
    for (let y = -c.height; y < c.height * 2; y += s * 5) for (let x = -c.width; x < c.width * 2; x += s * 9) { g.strokeText('PixelCraft', x, y); g.fillText('PixelCraft', x, y) }
  }
  return new Promise(r => c.toBlob(r, 'image/webp', 0.85))
}

function ProductForm({ arg }) {
  const isNew = arg === 'new'
  const q = useLoad(async () => {
    const [cats, rows] = await Promise.all([db.list('pc_categories', 'select=*&order=sort,name'), isNew ? [] : db.list('pc_products', `select=*,pc_product_images(*)&id=eq.${arg}`)])
    return { cats, p: rows[0] }
  }, [arg])
  return <Load q={q}>{({ cats, p }) => !isNew && !p ? <Empty>Product not found.</Empty> : <Form cats={cats} p={p} reload={q.reload} />}</Load>
}

function Form({ cats, p, reload }) {
  const [f, setF] = useState(() => p ? { ...p, discount_price: p.discount_price ?? '' } : { name: '', description: '', category_id: '', price: '', discount_price: '', product_type: TYPES[0], status: 'active', is_featured: false, is_free: false })
  const [images, setImages] = useState([]), [file, setFile] = useState(null), [mark, setMark] = useState(true)
  const [busy, run] = useAction()
  const { toast } = useApp()
  const set = k => e => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = e => {
    e.preventDefault()
    const ext = file?.name.split('.').pop().toLowerCase()
    if (file && !EXT.includes(ext)) return toast('Allowed file types: ' + EXT.join(', ').toUpperCase(), true)
    if (file && file.size > 50 * 1048576) return toast('The file is larger than 50 MB.', true)
    if (!f.is_free && !(Number(f.price) > 0)) return toast('Set a price above 0, or mark the product as free.', true)
    if (f.discount_price !== '' && Number(f.discount_price) >= Number(f.price)) return toast('Discount price must be lower than the price.', true)
    if (f.status === 'active' && !file && !f.file_path) return toast('Upload the digital file before publishing, or save as Draft.', true)
    run(async () => {
      const row = { name: f.name.trim(), description: f.description, category_id: f.category_id || null, price: f.is_free ? Number(f.price) || 0 : Number(f.price), discount_price: f.discount_price === '' || f.is_free ? null : Number(f.discount_price), product_type: f.product_type, status: f.status, is_featured: f.is_featured, is_free: f.is_free }
      const stamp = () => crypto.randomUUID()
      if (file) Object.assign(row, { file_path: await storage.upload('pc-files', stamp() + '.' + ext, file), file_format: ext.toUpperCase(), file_size: file.size })
      const urls = []
      for (const img of images) urls.push(storage.publicUrl('pc-previews', await storage.upload('pc-previews', stamp() + '.webp', await makePreview(img, mark))))
      if (urls.length && !f.cover_url) row.cover_url = urls[0]
      const [saved] = p ? await db.update('pc_products', 'id=eq.' + p.id, row) : await db.insert('pc_products', row)
      if (urls.length) await db.insert('pc_product_images', urls.map((url, i) => ({ product_id: saved.id, url, sort: (p?.pc_product_images.length || 0) + i })))
      if (p) { setImages([]); setFile(null); reload() }
      go('/admin/products')
    }, 'Product saved')
  }
  const removeImage = img => run(async () => {
    await db.remove('pc_product_images', 'id=eq.' + img.id)
    if (img.url === p.cover_url) await db.update('pc_products', 'id=eq.' + p.id, { cover_url: p.pc_product_images.find(i => i.id !== img.id)?.url || null })
    await storage.remove('pc-previews', [img.url.split('/pc-previews/')[1]]).catch(() => {})
    reload()
  }, 'Image removed')
  const check = (k, l) => <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-electric" checked={f[k]} onChange={set(k)} />{l}</label>
  return <form onSubmit={save} className="mx-auto max-w-3xl space-y-4">
    <div className={card + ' space-y-3 p-5'}>
      <Field label="Product name"><input className={input} required maxLength={150} value={f.name} onChange={set('name')} /></Field>
      <Field label="Description"><textarea className={input} rows={5} value={f.description} onChange={set('description')} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Category"><select className={input} required value={f.category_id || ''} onChange={set('category_id')}><option value="">Choose…</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Product type"><select className={input} value={f.product_type} onChange={set('product_type')}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Price (৳)"><input className={input} type="number" inputMode="decimal" min="0" step="0.01" value={f.price} onChange={set('price')} /></Field>
        <Field label="Discount price (৳, optional)"><input className={input} type="number" inputMode="decimal" min="0" step="0.01" value={f.discount_price} onChange={set('discount_price')} /></Field>
        <Field label="Status"><select className={input} value={f.status} onChange={set('status')}><option value="active">Active (visible)</option><option value="draft">Draft (hidden)</option><option value="archived">Archived (hidden from shop)</option></select></Field>
        <div className="flex flex-col justify-center gap-2">{check('is_featured', 'Featured product')}{check('is_free', 'Free product')}</div>
      </div>
    </div>
    <div className={card + ' space-y-3 p-5'}>
      <Field label="Preview images (PNG, JPG, WEBP; you can pick several)"><input className={input} type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={e => setImages([...e.target.files])} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-electric" checked={mark} onChange={e => setMark(e.target.checked)} />Add PixelCraft watermark to previews</label>
      {p?.pc_product_images.length > 0 && <div className="flex flex-wrap gap-2">{p.pc_product_images.map(i => <div key={i.id} className="relative"><img src={i.url} alt="" className="size-20 rounded-lg object-cover" /><button type="button" aria-label="Remove image" className="absolute -right-1 -top-1 rounded-full bg-red-600 p-1 text-white" onClick={() => removeImage(i)}><FiX size={12} /></button></div>)}</div>}
      <Field label="Downloadable file (PNG, JPG, PDF, SVG, PSD, AI, ZIP; max 50 MB)"><input className={input} type="file" accept={EXT.map(e => '.' + e).join(',')} onChange={e => setFile(e.target.files[0] || null)} /></Field>
      {p?.file_path && <p className="text-xs text-emerald-700">A {p.file_format} file is already uploaded. Choose a new one only to replace it.</p>}
    </div>
    <div className="flex gap-2"><button disabled={busy} className={primary}>{busy ? 'Saving…' : 'Save product'}</button><a className={ghost} href="#/admin/products">Cancel</a></div>
  </form>
}

function Categories() {
  const q = useLoad(() => db.list('pc_categories', 'select=*&order=sort,name'))
  const [name, setName] = useState(''), [edit, setEdit] = useState(null)
  const [busy, run] = useAction()
  const { confirm } = useApp()
  const submit = e => { e.preventDefault(); run(async () => {
    const row = { name: name.trim(), slug: slug(name) }
    edit ? await db.update('pc_categories', 'id=eq.' + edit, row) : await db.insert('pc_categories', { ...row, sort: 100 })
    setName(''); setEdit(null); q.reload()
  }, 'Category saved') }
  return <>
    <form onSubmit={submit} className="flex gap-2"><input aria-label="Category name" className={input} required maxLength={60} placeholder="Category name" value={name} onChange={e => setName(e.target.value)} /><button disabled={busy} className={primary}>{edit ? 'Save' : 'Add'}</button>{edit && <button type="button" className={ghost} onClick={() => { setEdit(null); setName('') }}>Cancel</button>}</form>
    <Load q={q}>{list => <Table head={['Name', 'Actions']} rows={list.map(c => [c.name, <div className="flex gap-2"><button aria-label="Edit" className={ghost} onClick={() => { setEdit(c.id); setName(c.name) }}><FiEdit2 /></button><button aria-label="Delete" className={danger} onClick={async () => await confirm(`Delete category "${c.name}"? Its products stay, without a category.`) && run(async () => { await db.remove('pc_categories', 'id=eq.' + c.id); q.reload() }, 'Deleted')}><FiTrash2 /></button></div>])} />}</Load>
  </>
}

function Orders() {
  const q = useLoad(() => db.list('pc_orders', 'select=*,pc_profiles(full_name,email,phone),pc_order_items(*)&order=created_at.desc&limit=2000'))
  const [filter, setFilter] = useState(''), [term, setTerm] = useState('')
  const [busy, run] = useAction()
  const { confirm } = useApp()
  const change = async (o, status) => {
    if (!await confirm(`Change order #${o.order_no} to ${label(status)}?`)) return
    run(async () => { await db.update('pc_orders', 'id=eq.' + o.id, { status }); q.reload() }, 'Order updated')
  }
  return <>
    <div className="grid gap-2 sm:grid-cols-[1fr_auto]"><input aria-label="Search orders" className={input} placeholder="Search order number, customer, product…" value={term} onChange={e => setTerm(e.target.value)} />
      <select aria-label="Status" className={input} value={filter} onChange={e => setFilter(e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s} value={s}>{label(s)}</option>)}</select></div>
    <Load q={q}>{list => <Table head={['Order', 'Customer', 'Items', 'Total', 'Status', 'Change']} empty="No orders found."
      rows={list.filter(o => (!filter || o.status === filter) && [o.order_no, o.pc_profiles?.full_name, o.pc_profiles?.email, ...o.pc_order_items.map(i => i.name)].join(' ').toLowerCase().includes(term.toLowerCase())).map(o => [
        <div>#{o.order_no}<p className="text-xs text-slate-500">{date(o.created_at)}</p></div>, <div>{o.pc_profiles?.full_name}<p className="text-xs text-slate-500">{o.pc_profiles?.email}</p></div>,
        <div className="max-w-52 text-xs">{o.pc_order_items.map(i => i.name).join(', ')}</div>, money(o.total), <Badge s={o.status} />,
        <select aria-label="Change status" disabled={busy} className={input} value={o.status} onChange={e => change(o, e.target.value)}>{STATUSES.map(s => <option key={s} value={s}>{label(s)}</option>)}</select>])} />}</Load>
  </>
}

function Customers() {
  const q = useLoad(() => db.list('pc_profiles', 'select=*,pc_orders(total,status)&role=eq.customer&order=created_at.desc'))
  const [term, setTerm] = useState('')
  return <><input aria-label="Search customers" className={input} placeholder="Search name, email, phone…" value={term} onChange={e => setTerm(e.target.value)} />
    <Load q={q}>{list => <Table head={['Name', 'Email', 'Phone', 'Orders', 'Spent', 'Joined']} empty="No customers found."
      rows={list.filter(c => [c.full_name, c.email, c.phone].join(' ').toLowerCase().includes(term.toLowerCase())).map(c => [c.full_name || '—', c.email, c.phone || '—', c.pc_orders.length, money(c.pc_orders.filter(o => SOLD.includes(o.status)).reduce((s, o) => s + Number(o.total), 0)), date(c.created_at)])} />}</Load></>
}

function Payments() {
  const q = useLoad(() => db.list('pc_payments', 'select=*,pc_orders(order_no,status),pc_profiles(full_name,email)&order=created_at.desc&limit=2000'))
  const [busy, run] = useAction()
  const { confirm } = useApp()
  const review = async (p, ok) => {
    if (!await confirm(ok ? `Approve ${money(p.amount)}? First confirm that transaction ${p.trx_id} really arrived in your ${label(p.method)} account.` : `Reject transaction ${p.trx_id}?`)) return
    run(async () => { await db.rpc('pc_review_payment', { p_payment: p.id, p_approve: ok, p_note: ok ? '' : 'Transaction could not be verified.' }); q.reload() }, ok ? 'Payment approved' : 'Payment rejected')
  }
  return <Load q={q}>{list => <Table head={['Order', 'Customer', 'Method', 'Transaction', 'Amount', 'Status', 'Actions']} empty="No payment submissions yet."
    rows={list.map(p => ['#' + p.pc_orders?.order_no, p.pc_profiles?.full_name || p.pc_profiles?.email, label(p.method), <div>{p.trx_id}<p className="text-xs text-slate-500">from {p.sender}</p></div>, money(p.amount), <Badge s={p.status} />,
      p.status === 'submitted' ? <div className="flex gap-2"><button disabled={busy} className={primary} onClick={() => review(p, true)}>Approve</button><button disabled={busy} className={danger} onClick={() => review(p, false)}>Reject</button></div> : date(p.updated_at)])} />}</Load>
}

function Discounts() {
  const q = useLoad(() => db.list('pc_products', 'select=id,name,price,discount_price,is_free&is_free=is.false&order=name'))
  const [busy, run] = useAction()
  const apply = (e, p) => { e.preventDefault(); const v = e.target.elements.d.value
    run(async () => { if (v !== '' && Number(v) >= p.price) throw new Error('Discount price must be lower than the price.'); await db.update('pc_products', 'id=eq.' + p.id, { discount_price: v === '' ? null : Number(v) }); q.reload() }, 'Discount saved') }
  return <Load q={q}>{list => <Table head={['Product', 'Price', 'Discount price (empty = none)']} empty="Add paid products first."
    rows={list.map(p => [p.name, money(p.price), <form className="flex gap-2" onSubmit={e => apply(e, p)}><input name="d" aria-label={'Discount for ' + p.name} className={input + ' !w-28'} type="number" min="0" step="0.01" defaultValue={p.discount_price ?? ''} /><button disabled={busy} className={ghost}>Save</button></form>])} />}</Load>
}

function Coupons() {
  const q = useLoad(() => db.list('pc_coupons', 'select=*&order=created_at.desc'))
  const [f, setF] = useState({ code: '', percent: '', max_uses: '', expires_at: '' })
  const [busy, run] = useAction()
  const { confirm } = useApp()
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const add = e => { e.preventDefault(); run(async () => {
    await db.insert('pc_coupons', { code: f.code.trim().toUpperCase(), percent: Number(f.percent), max_uses: f.max_uses ? Number(f.max_uses) : null, expires_at: f.expires_at ? new Date(f.expires_at + 'T23:59:59').toISOString() : null })
    setF({ code: '', percent: '', max_uses: '', expires_at: '' }); q.reload()
  }, 'Coupon created') }
  return <>
    <form onSubmit={add} className={card + ' grid gap-3 p-4 sm:grid-cols-5 sm:items-end'}>
      <Field label="Code"><input className={input} required minLength={3} maxLength={30} value={f.code} onChange={set('code')} /></Field>
      <Field label="Percent off"><input className={input} required type="number" min="1" max="100" value={f.percent} onChange={set('percent')} /></Field>
      <Field label="Max uses (optional)"><input className={input} type="number" min="1" value={f.max_uses} onChange={set('max_uses')} /></Field>
      <Field label="Expires (optional)"><input className={input} type="date" value={f.expires_at} onChange={set('expires_at')} /></Field>
      <button disabled={busy} className={primary}>Create coupon</button>
    </form>
    <Load q={q}>{list => <Table head={['Code', 'Off', 'Max uses', 'Expires', 'State', 'Actions']} empty="No coupons yet."
      rows={list.map(c => [<b>{c.code}</b>, c.percent + '%', c.max_uses || 'No limit', date(c.expires_at) || 'Never', <Badge s={c.active ? 'active' : 'archived'} />,
        <div className="flex gap-2"><button className={ghost} onClick={() => run(async () => { await db.update('pc_coupons', 'id=eq.' + c.id, { active: !c.active }); q.reload() }, 'Updated')}>{c.active ? 'Disable' : 'Enable'}</button><button aria-label="Delete" className={danger} onClick={async () => await confirm(`Delete coupon ${c.code}?`) && run(async () => { await db.remove('pc_coupons', 'id=eq.' + c.id); q.reload() }, 'Deleted')}><FiTrash2 /></button></div>])} />}</Load>
  </>
}

function Reviews() {
  const q = useLoad(() => db.list('pc_reviews', 'select=*,pc_products(name)&order=created_at.desc'))
  const [, run] = useAction()
  const { confirm } = useApp()
  return <Load q={q}>{list => <Table head={['Product', 'Rating', 'Review', 'State', 'Actions']} empty="No reviews yet. Only real buyers can write one."
    rows={list.map(r => [r.pc_products?.name, r.rating + '/5', <div className="max-w-64 whitespace-normal">{r.comment}<p className="text-xs text-slate-500">{r.author}</p></div>, <Badge s={r.approved ? 'approved' : 'pending'} />,
      <div className="flex gap-2"><button className={ghost} onClick={() => run(async () => { await db.update('pc_reviews', 'id=eq.' + r.id, { approved: !r.approved }); q.reload() }, 'Updated')}>{r.approved ? 'Hide' : 'Approve'}</button><button aria-label="Delete" className={danger} onClick={async () => await confirm('Delete this review?') && run(async () => { await db.remove('pc_reviews', 'id=eq.' + r.id); q.reload() }, 'Deleted')}><FiTrash2 /></button></div>])} />}</Load>
}

export function toCsv(head, rows) {
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"' }
  return '﻿' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n')
}

export function buildReport(type, { orders, payments, customers }, from, to) {
  const day = d => new Date(d).toLocaleDateString('en-CA')
  const inRange = x => (!from || day(x.created_at) >= from) && (!to || day(x.created_at) <= to)
  const o = orders.filter(inRange), sold = o.filter(x => SOLD.includes(x.status))
  const group = (len) => { const m = {}; sold.forEach(x => { const k = day(x.created_at).slice(0, len); m[k] ||= [k, 0, 0]; m[k][1]++; m[k][2] += Number(x.total) }); return Object.values(m).sort() }
  const name = x => x.pc_profiles?.full_name || x.pc_profiles?.email || ''
  if (type === 'sales') return [['Order', 'Date', 'Customer', 'Total'], sold.map(x => [x.order_no, day(x.created_at), name(x), Number(x.total)])]
  if (type === 'monthly') return [['Month', 'Orders', 'Sales'], group(7)]
  if (type === 'annual') return [['Year', 'Orders', 'Sales'], group(4)]
  if (type === 'products') { const m = {}; sold.forEach(x => x.pc_order_items.forEach(i => { m[i.product_id] ||= [i.name, 0, 0]; m[i.product_id][1]++; m[i.product_id][2] += Number(i.unit_price) })); return [['Product', 'Units', 'Sales before coupons'], Object.values(m).sort((a, b) => b[1] - a[1])] }
  if (type === 'customers') return [['Name', 'Email', 'Joined', 'Orders in period', 'Spent in period'], customers.map(c => [c.full_name, c.email, day(c.created_at), o.filter(x => x.user_id === c.id).length, sold.filter(x => x.user_id === c.id).reduce((s, x) => s + Number(x.total), 0)])]
  if (type === 'orders') return [['Order', 'Date', 'Customer', 'Status', 'Total'], o.map(x => [x.order_no, day(x.created_at), name(x), label(x.status), Number(x.total)])]
  return [['Date', 'Customer', 'Method', 'Transaction', 'Status', 'Amount'], payments.filter(inRange).map(p => [day(p.created_at), name(p), label(p.method), p.trx_id, label(p.status), Number(p.amount)])]
}

function Reports() {
  const q = useLoad(async () => {
    const [orders, payments, customers] = await Promise.all([
      db.list('pc_orders', 'select=*,pc_profiles(full_name,email),pc_order_items(*)&order=created_at.desc&limit=10000'),
      db.list('pc_payments', 'select=*,pc_profiles(full_name,email)&order=created_at.desc&limit=10000'),
      db.list('pc_profiles', 'select=*&role=eq.customer')])
    return { orders, payments, customers }
  })
  const [type, setType] = useState('sales'), [from, setFrom] = useState(''), [to, setTo] = useState(''), [term, setTerm] = useState('')
  const names = { sales: 'Total sales', monthly: 'Monthly sales', annual: 'Annual sales', products: 'Product sales', customers: 'Customer report', orders: 'Order report', payments: 'Payment report' }
  return <Load q={q}>{data => {
    const [head, all] = buildReport(type, data, from, to)
    const rows = all.filter(r => r.join(' ').toLowerCase().includes(term.toLowerCase()))
    const money_ = head.findIndex(h => /sales|total|spent|amount/i.test(h))
    const csv = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([toCsv(head, rows)], { type: 'text/csv' })), download: `pixelcraft-${type}.csv` }); a.click(); URL.revokeObjectURL(a.href) }
    return <>
      <div className="grid grid-cols-2 gap-2 print:hidden md:grid-cols-4">
        <Field label="Report"><select className={input} value={type} onChange={e => setType(e.target.value)}>{Object.entries(names).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Search"><input className={input} value={term} onChange={e => setTerm(e.target.value)} /></Field>
        <Field label="From"><input className={input} type="date" value={from} onChange={e => setFrom(e.target.value)} /></Field>
        <Field label="To"><input className={input} type="date" value={to} onChange={e => setTo(e.target.value)} /></Field>
      </div>
      <div className="flex flex-wrap gap-2 print:hidden"><button className={ghost} onClick={csv}><FiDownload /> CSV</button><button className={ghost} onClick={() => print()}><FiPrinter /> Print / Save as PDF</button></div>
      <div><p className="font-extrabold text-navy">PixelCraft · {names[type]}</p><p className="text-xs text-slate-500">{from || 'Start'} to {to || 'today'} · {rows.length} rows{money_ >= 0 && ' · Total ' + money(rows.reduce((s, r) => s + Number(r[money_] || 0), 0))}</p></div>
      <Table head={head} rows={rows} empty="No data for this selection." />
    </>
  }}</Load>
}

function SiteSettings() {
  const q = useLoad(async () => (await db.list('pc_settings'))[0])
  return <Load q={q}>{s => <SettingsForm s={s} />}</Load>
}
function SettingsForm({ s }) {
  const { refreshSite } = useApp()
  const [f, setF] = useState(s)
  const [busy, run] = useAction()
  const field = (k, l, area) => <Field label={l}>{area ? <textarea className={input} rows={3} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /> : <input className={input} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />}</Field>
  return <form className={card + ' max-w-2xl space-y-3 p-5'} onSubmit={e => { e.preventDefault(); const { id, updated_at, ...row } = f; run(async () => { await db.update('pc_settings', 'id=eq.1', row); await refreshSite() }, 'Settings saved') }}>
    <p className="text-sm text-slate-500">Payment numbers are shown to customers at checkout. Leave a method empty to hide it. Never enter a PIN or password.</p>
    <div className="space-y-3 rounded-xl border border-electric/30 bg-electric/5 p-4">
      <label className="flex items-center gap-2 text-sm font-semibold text-navy"><input type="checkbox" className="size-5 accent-electric" checked={f.launch_open} onChange={e => setF({ ...f, launch_open: e.target.checked })} />Website is open to everyone</label>
      <p className="text-xs text-slate-500">Untick to show visitors only the opening announcement below. You, as admin, always see the full website.</p>
      {field('launch_title', 'Announcement title')}{field('launch_sponsor', 'Sponsor line (empty = hide)')}{field('launch_message', 'Announcement text (guest names, leaflet text, etc.)', true)}
    </div>
    <div className="space-y-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4">
      {field('whatsapp', 'WhatsApp number for customer chat (empty = hide button)')}
      <label className="flex items-center gap-2 text-sm font-semibold text-navy"><input type="checkbox" className="size-5 accent-electric" checked={f.whatsapp_online} onChange={e => setF({ ...f, whatsapp_online: e.target.checked })} />I am online now (shows “We are online now”)</label>
    </div>
    {field('bkash', 'bKash number')}{field('nagad', 'Nagad number')}{field('bank', 'Bank transfer details', true)}{field('email', 'Contact email')}{field('phone', 'Contact phone')}{field('about', 'About PixelCraft', true)}
    <button disabled={busy} className={primary}>Save settings</button>
  </form>
}

function Logs() {
  const q = useLoad(() => db.list('pc_activity_logs', 'select=*&order=id.desc&limit=200'))
  return <Load q={q}>{list => <Table head={['When', 'Action', 'Record', 'Details']} rows={list.map(l => [new Date(l.created_at).toLocaleString(), label(l.action), l.entity.replace('pc_', ''), l.details])} />}</Load>
}
