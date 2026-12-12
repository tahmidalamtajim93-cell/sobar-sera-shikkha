import { useState } from 'react'
import { FiSearch, FiShoppingCart, FiDownload, FiImage, FiStar, FiTrash2, FiShield, FiZap, FiLayers, FiUserPlus, FiCreditCard, FiArrowRight, FiType, FiInstagram, FiYoutube, FiFileText, FiAward, FiGrid } from 'react-icons/fi'
import { db, configured } from './api'
import { useApp, useLoad, useAction, Load, Empty, Field, go, money, date, priceOf, primary, ghost, input, card } from './ui'
import { download } from './account'

const products = (q = '') => configured ? db.list('pc_products', 'select=*,pc_categories(name,slug)&status=eq.active&order=created_at.desc&limit=500' + q) : Promise.resolve([])
export const categories = () => configured ? db.list('pc_categories', 'select=*&order=sort,name') : Promise.resolve([])

// Units sold per product, from the public ranking function.
const sales = () => configured ? db.rpc('pc_best_sellers', {}).catch(() => []) : Promise.resolve([])

export function ProductCard({ p }) {
  const { cart, addToCart } = useApp()
  const inCart = cart.some(c => c.id === p.id)
  return (
    <article className={card + ' group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg'}>
      <a href={'#/product/' + p.id} className="relative block aspect-[4/3] bg-slate-100">
        {p.cover_url ? <img src={p.cover_url} alt={p.name} loading="lazy" className="size-full object-cover" /> : <FiImage className="absolute inset-0 m-auto size-10 text-slate-300" />}
        {p.is_free ? <span className="absolute left-2 top-2 rounded-full bg-cyan px-2.5 py-0.5 text-xs font-bold text-navy">FREE</span>
          : p.discount_price != null && <span className="absolute left-2 top-2 rounded-full bg-electric px-2.5 py-0.5 text-xs font-bold text-white">-{Math.round((1 - p.discount_price / p.price) * 100)}%</span>}
      </a>
      <div className="flex flex-1 flex-col p-3">
        <p className="text-xs text-slate-500">{p.pc_categories?.name || p.product_type}</p>
        <a href={'#/product/' + p.id} className="line-clamp-2 flex-1 font-semibold text-navy">{p.name}</a>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold text-electric">{p.is_free ? 'Free' : money(priceOf(p))}{!p.is_free && p.discount_price != null && <s className="ml-1.5 text-xs font-normal text-slate-400">{money(p.price)}</s>}</p>
          <button aria-label={'Add ' + p.name + ' to cart'} className={ghost + ' !px-3 !py-2'} onClick={() => inCart ? go('/cart') : addToCart(p)}><FiShoppingCart />{inCart && '✓'}</button>
        </div>
      </div>
    </article>
  )
}
const Grid = ({ items, empty = 'No designs published yet. Please check back soon.' }) => items.length
  ? <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{items.map(p => <ProductCard key={p.id} p={p} />)}</div>
  : <Empty>{empty}</Empty>

const Section = ({ title, to, children }) => (
  <section className="mx-auto max-w-6xl px-4 py-8">
    <div className="mb-4 flex items-end justify-between"><h2 className="text-xl font-extrabold text-navy sm:text-2xl">{title}</h2>{to && <a href={'#' + to} className="text-sm font-semibold text-electric">View all →</a>}</div>
    {children}
  </section>
)

export function Home() {
  const q = useLoad(async () => {
    const [list, cats, top, reviews] = await Promise.all([products(), categories(), sales(),
      configured ? db.list('pc_reviews', 'select=*&approved=is.true&order=created_at.desc&limit=6') : []])
    return { list, cats, top, reviews }
  })
  const [term, setTerm] = useState('')
  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '44px 44px' }} />
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-electric/50 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 size-96 rounded-full bg-cyan/25 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-white/5 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-cyan"><span className="size-1.5 rounded-full bg-cyan" />Design. Create. Sell.</p>
            <h1 className="text-4xl font-extrabold leading-[1.08] sm:text-6xl">Graphic designs, <span className="bg-gradient-to-r from-cyan to-blue-400 bg-clip-text text-transparent">ready for your next project.</span></h1>
            <p className="mt-5 max-w-xl text-base text-slate-300 sm:text-lg">Logos, social media kits, business cards, certificates and more. Pay with bKash, Nagad or bank transfer and download your files after approval.</p>
            <form className="mt-8 flex max-w-xl gap-2 rounded-2xl bg-white p-1.5 shadow-2xl shadow-black/30" onSubmit={e => { e.preventDefault(); go('/shop?q=' + encodeURIComponent(term)) }}>
              <input aria-label="Search designs" className="min-w-0 flex-1 rounded-xl px-3.5 py-2.5 text-sm text-navy outline-none" placeholder="Search logos, posters, cards…" value={term} onChange={e => setTerm(e.target.value)} />
              <button className={primary}><FiSearch /> Search</button>
            </form>
            <div className="mt-5 flex flex-wrap gap-2 text-xs">{['Logo Design', 'Business Cards', 'Certificates', 'Posters'].map(t => <a key={t} href={'#/shop?q=' + encodeURIComponent(t.split(' ')[0])} className="rounded-full border border-white/20 px-3 py-1 text-slate-200 hover:border-cyan hover:text-white">{t}</a>)}</div>
          </div>
          <div className="relative mx-auto hidden h-80 w-full max-w-md lg:block" aria-hidden="true">
            <div className="absolute left-2 top-4 w-52 -rotate-6 rounded-2xl bg-white p-3 shadow-2xl"><div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan"><FiType className="size-10 text-white" /></div><p className="mt-2 text-xs font-bold text-navy">Logo Design</p></div>
            <div className="absolute right-0 top-0 w-48 rotate-6 rounded-2xl bg-white p-3 shadow-2xl"><div className="flex aspect-square items-center justify-center rounded-xl bg-gradient-to-br from-navy to-electric"><FiInstagram className="size-10 text-white" /></div><p className="mt-2 text-xs font-bold text-navy">Social Media Post</p></div>
            <div className="absolute bottom-0 left-16 w-56 rotate-2 rounded-2xl bg-white p-3 shadow-2xl"><div className="flex aspect-video items-center justify-center rounded-xl bg-gradient-to-br from-cyan to-electric"><FiYoutube className="size-10 text-white" /></div><p className="mt-2 text-xs font-bold text-navy">YouTube Thumbnail</p></div>
          </div>
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl gap-3 px-4 py-6 sm:grid-cols-3">
        {[[FiShield, 'Protected downloads', 'Paid files unlock only for the buyer.'], [FiZap, 'Simple local payment', 'bKash, Nagad or bank transfer, checked by hand.'], [FiLayers, 'Clear file formats', 'The format and size are listed on every design.']].map(([I, t, d]) =>
          <div key={t} className={card + ' flex items-start gap-3 p-4'}><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-electric/10 text-electric"><I className="size-5" /></span><div><p className="text-sm font-bold text-navy">{t}</p><p className="text-xs text-slate-500">{d}</p></div></div>)}
      </div>
      <Load q={q}>{({ list, cats, top, reviews }) => {
        const best = top.map(t => list.find(p => p.id === t.product_id)).filter(Boolean).slice(0, 4)
        const featured = list.filter(p => p.is_featured).slice(0, 8), free = list.filter(p => p.is_free).slice(0, 4)
        return <>
          {featured.length > 0 && <Section title="Featured designs" to="/featured"><Grid items={featured} /></Section>}
          <Section title="Popular categories" to="/categories"><CategoryTiles cats={cats.slice(0, 8)} list={list} /></Section>
          <Section title="New arrivals" to="/new"><Grid items={list.slice(0, 8)} /></Section>
          {best.length > 0 && <Section title="Best sellers" to="/best"><Grid items={best} /></Section>}
          {free.length > 0 && <Section title="Free resources" to="/free"><Grid items={free} /></Section>}
          {reviews.length > 0 && <Section title="Customer reviews"><div className="grid gap-3 md:grid-cols-3">{reviews.map(r => <Review key={r.id} r={r} />)}</div></Section>}
        </>
      }}</Load>
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-5 text-center text-xl font-extrabold text-navy sm:text-2xl">How it works</h2>
        <div className="grid gap-4 md:grid-cols-3">{[[FiSearch, '1. Pick a design', 'Browse the shop, check the previews and add what you like to your cart.'], [FiCreditCard, '2. Pay and submit', 'Send the amount by bKash, Nagad or bank, then enter your transaction ID.'], [FiDownload, '3. Download', 'After we verify the payment, your files unlock in My Downloads.']].map(([I, t, d]) =>
          <div key={t} className={card + ' p-5 text-center'}><span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-electric to-cyan text-white"><I className="size-6" /></span><p className="font-bold text-navy">{t}</p><p className="mt-1 text-sm text-slate-500">{d}</p></div>)}</div>
      </section>
    </>
  )
}

const tileIcons = [FiType, FiInstagram, FiImage, FiYoutube, FiFileText, FiLayers, FiGrid, FiAward]
const CategoryTiles = ({ cats, list }) => cats.length ? (
  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
    {cats.map((c, i) => { const I = tileIcons[i % tileIcons.length]; return <a key={c.id} href={'#/shop?cat=' + c.slug} className={card + ' group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-electric hover:shadow-md'}>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-electric/10 text-electric transition group-hover:bg-electric group-hover:text-white"><I className="size-5" /></span>
      <span className="min-w-0"><p className="truncate text-sm font-bold text-navy">{c.name}</p><p className="text-xs text-slate-500">{list.filter(p => p.category_id === c.id).length} designs</p></span></a> })}
  </div>) : <Empty>Categories will appear here.</Empty>

const Review = ({ r }) => <div className={card + ' p-4'}>
  <p className="flex text-amber-500">{Array.from({ length: r.rating }, (_, i) => <FiStar key={i} className="fill-current" />)}</p>
  <p className="mt-2 text-sm text-slate-700">{r.comment}</p><p className="mt-2 text-xs text-slate-500">{r.author || 'Verified customer'} · {date(r.created_at)}</p></div>

export function Categories() {
  const q = useLoad(() => Promise.all([categories(), products()]))
  return <Section title="Categories"><Load q={q}>{([cats, list]) => <CategoryTiles cats={cats} list={list} />}</Load></Section>
}

const titles = { shop: 'Shop', designs: 'All designs', featured: 'Featured designs', new: 'New arrivals', best: 'Best sellers', free: 'Free designs' }
export function Shop({ view, params }) {
  const q = useLoad(() => Promise.all([products(), categories(), sales()]), [view])
  const [term, setTerm] = useState(params.get('q') || '')
  const [cat, setCat] = useState(params.get('cat') || '')
  const [sort, setSort] = useState('new')
  return (
    <Section title={titles[view]}>
      <div className="mb-5 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input aria-label="Search" className={input} placeholder="Search by name or description…" value={term} onChange={e => setTerm(e.target.value)} />
        <Load q={q}>{([, cats]) => <select aria-label="Category" className={input} value={cat} onChange={e => setCat(e.target.value)}><option value="">All categories</option>{cats.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>}</Load>
        <select aria-label="Sort" className={input} value={sort} onChange={e => setSort(e.target.value)}><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>
      </div>
      <Load q={q}>{([all, , top]) => {
        const rank = new Map(top.map((t, i) => [t.product_id, i]))
        let list = all.filter(p => (!cat || p.pc_categories?.slug === cat) && (p.name + ' ' + p.description).toLowerCase().includes(term.trim().toLowerCase()))
        if (view === 'featured') list = list.filter(p => p.is_featured)
        if (view === 'free') list = list.filter(p => p.is_free)
        if (view === 'best') list = list.filter(p => rank.has(p.id)).sort((a, b) => rank.get(a.id) - rank.get(b.id))
        if (sort !== 'new') list = [...list].sort((a, b) => (priceOf(a) - priceOf(b)) * (sort === 'low' ? 1 : -1))
        return <Grid items={list} empty="No designs match yet." />
      }}</Load>
    </Section>
  )
}

export function Product({ id }) {
  const { user, addToCart } = useApp()
  const q = useLoad(async () => {
    const [p] = await db.list('pc_products', `select=*,pc_categories(name),pc_product_images(*)&id=eq.${id}`)
    const reviews = await db.list('pc_reviews', `select=*&product_id=eq.${id}&order=created_at.desc`)
    const owned = user && p ? await db.rpc('pc_can_download', { p_product: id }) : false
    return { p, reviews, owned }
  }, [id, user?.id])
  const [img, setImg] = useState(null)
  const [busy, run] = useAction()
  const [rating, setRating] = useState(5), [comment, setComment] = useState('')
  return <div className="mx-auto max-w-6xl px-4 py-8"><Load q={q}>{({ p, reviews, owned }) => {
    if (!p) return <Empty>This design is not available.</Empty>
    const images = [...new Set([p.cover_url, ...[...p.pc_product_images].sort((a, b) => a.sort - b.sort).map(i => i.url)].filter(Boolean))]
    const mine = reviews.find(r => r.user_id === user?.id)
    return <>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <div className={card + ' relative aspect-[4/3] overflow-hidden bg-slate-100'}>{images.length ? <img src={img || images[0]} alt={p.name} className="size-full object-contain" /> : <FiImage className="absolute inset-0 m-auto size-12 text-slate-300" />}</div>
          {images.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto">{images.map(u => <button key={u} onClick={() => setImg(u)} className="size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-slate-300"><img src={u} alt="Preview" className="size-full object-cover" /></button>)}</div>}
        </div>
        <div>
          <p className="text-sm font-semibold text-electric">{p.pc_categories?.name}</p>
          <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">{p.name}</h1>
          <p className="mt-3 text-3xl font-extrabold text-navy">{p.is_free ? 'Free' : money(priceOf(p))}{!p.is_free && p.discount_price != null && <s className="ml-2 text-base font-normal text-slate-400">{money(p.price)}</s>}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {owned && p.file_path ? <button disabled={busy} className={primary} onClick={() => run(() => download(p), 'Download started')}><FiDownload /> Download</button>
              : p.is_free && !user ? <a href="#/login" className={primary}>Log in to download</a>
              : <><button className={primary} onClick={() => { addToCart(p); go('/cart') }}>Buy now</button><button className={ghost} onClick={() => addToCart(p)}><FiShoppingCart /> Add to cart</button></>}
          </div>
          <dl className={card + ' mt-5 grid grid-cols-2 gap-3 p-4 text-sm'}>
            {[['Type', p.product_type], ['Format', p.file_format], ['File size', p.file_size ? (p.file_size / 1048576).toFixed(2) + ' MB' : ''], ['Uploaded', date(p.created_at)]].filter(x => x[1]).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-semibold text-navy">{v}</dd></div>)}
          </dl>
          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{p.description}</p>
        </div>
      </div>
      <h2 className="mb-3 mt-10 text-lg font-extrabold text-navy">Reviews</h2>
      {reviews.length ? <div className="grid gap-3 md:grid-cols-3">{reviews.map(r => <div key={r.id}><Review r={r} />{!r.approved && <p className="mt-1 text-xs text-amber-600">Waiting for approval</p>}</div>)}</div> : <Empty>No reviews yet.</Empty>}
      {owned && user && !mine && <form className={card + ' mt-4 max-w-lg space-y-3 p-4'} onSubmit={e => { e.preventDefault(); run(async () => { await db.insert('pc_reviews', { product_id: p.id, rating: Number(rating), comment, author: user.full_name }); q.reload() }, 'Thanks! Your review will appear after approval.') }}>
        <Field label="Rating"><select className={input} value={rating} onChange={e => setRating(e.target.value)}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} stars</option>)}</select></Field>
        <Field label="Your review"><textarea className={input} required maxLength={1000} value={comment} onChange={e => setComment(e.target.value)} /></Field>
        <button disabled={busy} className={primary}>Submit review</button>
      </form>}
    </>
  }}</Load></div>
}

export function Cart() {
  const { cart, setCart, user } = useApp()
  const [coupon, setCoupon] = useState('')
  const [busy, run] = useAction()
  const subtotal = cart.reduce((s, p) => s + priceOf(p), 0)
  const checkout = () => run(async () => {
    const id = await db.rpc('pc_place_order', { p_products: cart.map(p => p.id), p_coupon: coupon || null })
    setCart([]); go('/order/' + id)
  }, 'Order placed')
  return (
    <Section title="Your cart">
      {!cart.length ? <Empty>Your cart is empty. <a href="#/shop" className="font-semibold text-electric">Browse designs</a></Empty> :
        <div className="grid gap-5 md:grid-cols-[1fr_320px]">
          <div className="space-y-3">{cart.map(p => <div key={p.id} className={card + ' flex items-center gap-3 p-3'}>
            <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">{p.cover_url && <img src={p.cover_url} alt="" className="size-full object-cover" />}</div>
            <div className="min-w-0 flex-1"><p className="truncate font-semibold text-navy">{p.name}</p><p className="text-sm text-electric">{money(priceOf(p))}</p></div>
            <button aria-label="Remove" className={ghost} onClick={() => setCart(cart.filter(c => c.id !== p.id))}><FiTrash2 /></button>
          </div>)}</div>
          <div className={card + ' h-fit space-y-3 p-4'}>
            <p className="font-bold text-navy">Order summary</p>
            <p className="flex justify-between text-sm"><span>{cart.length} item(s)</span><span>{money(subtotal)}</span></p>
            <Field label="Coupon code (optional)"><input className={input} value={coupon} onChange={e => setCoupon(e.target.value.toUpperCase())} /></Field>
            <p className="text-xs text-slate-500">Any coupon discount is applied when you place the order.</p>
            <p className="flex justify-between border-t border-slate-200 pt-3 font-extrabold text-navy"><span>Total</span><span>{money(subtotal)}</span></p>
            {user ? <button disabled={busy} className={primary + ' w-full'} onClick={checkout}>{busy ? 'Placing order…' : 'Place order'}</button> : <a href="#/login" className={primary + ' w-full'}>Log in to checkout</a>}
            <p className="text-xs text-slate-500">Digital designs are sold one licence per order, so there is no quantity to change.</p>
          </div>
        </div>}
    </Section>
  )
}

export function Info({ page }) {
  const q = useLoad(async () => configured ? (await db.list('pc_settings'))[0] || {} : {})
  return <Section title={page === 'about' ? 'About PixelCraft' : 'Contact'}><Load q={q}>{s => <div className={card + ' max-w-2xl space-y-3 p-5 text-sm leading-relaxed text-slate-700'}>
    {page === 'about' ? <p className="whitespace-pre-line">{s.about || 'PixelCraft is a graphic design marketplace for ready-made digital designs. Design. Create. Sell.'}</p>
      : s.email || s.phone ? <>{s.email && <p>Email: <a className="font-semibold text-electric" href={'mailto:' + s.email}>{s.email}</a></p>}{s.phone && <p>Phone: <a className="font-semibold text-electric" href={'tel:' + s.phone}>{s.phone}</a></p>}</>
      : <p>Contact details will be published here soon.</p>}
  </div>}</Load></Section>
}
