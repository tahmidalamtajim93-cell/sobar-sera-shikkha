import { createRoot } from 'react-dom/client'
import { useEffect, useState, useCallback, useRef } from 'react'
import { FiShoppingCart, FiUser, FiMenu, FiX } from 'react-icons/fi'
import { FaWhatsapp } from 'react-icons/fa'
import { auth, db, configured, getSession, onSession } from './api'
import { Ctx, Logo, Empty, Spinner, card, primary, ghost } from './ui'
import { Home, Shop, Categories, Product, Cart, Info } from './shop'
import { Account, AuthPage, OrderPage } from './account'
import Admin from './admin'
import { Event } from './event'

const GAMES_MODE = process.env.APP_MODE === 'games'
const LINKS = [['/', 'Home'], ['/shop', 'Shop'], ['/designs', 'All Designs'], ['/categories', 'Categories'], ['/featured', 'Featured'], ['/new', 'New'], ['/best', 'Best Sellers'], ['/free', 'Free'], ['/about', 'About'], ['/contact', 'Contact']]
const parse = () => { const [path, query] = location.hash.slice(1).split('?'); return { parts: (path || '/').split('/').filter(Boolean), params: new URLSearchParams(query) } }
const stored = () => { try { return JSON.parse(localStorage.getItem('pc_cart')) || [] } catch { return [] } }

function App() {
  const [route, setRoute] = useState(parse)
  const [user, setUser] = useState(null), [ready, setReady] = useState(false)
  const [cart, setCart] = useState(stored)
  const [site, setSite] = useState(configured ? undefined : { launch_open: true })
  const [toasts, setToasts] = useState([]), [ask, setAsk] = useState(null), [menu, setMenu] = useState(false)
  const toastId = useRef(0)

  const toast = useCallback((text, bad) => {
    const id = ++toastId.current
    setToasts(t => [...t, { id, text, bad }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500)
  }, [])
  const confirm = useCallback(text => new Promise(resolve => setAsk({ text, resolve })), [])
  const refreshUser = useCallback(async () => {
    const id = getSession()?.user?.id || jwtSub(getSession()?.access_token)
    try { setUser(id && configured ? (await db.list('pc_profiles', 'select=*&id=eq.' + id))[0] || null : null) }
    catch (e) { setUser(null); toast(e.message, true) }
    setReady(true)
  }, [toast])

  const refreshSite = useCallback(() => configured && db.list('pc_settings').then(r => setSite(r[0] || { launch_open: false }), () => setSite(s => s || { launch_open: false })), [])
  useEffect(() => { refreshSite() }, [refreshSite])
  useEffect(() => {
    const onHash = () => { setRoute(parse()); setMenu(false); scrollTo(0, 0) }
    addEventListener('hashchange', onHash)
    let last = jwtSub(getSession()?.access_token)
    const off = onSession(s => { const now = jwtSub(s?.access_token); if (now !== last) { last = now; setReady(false); refreshUser() } })
    auth.fromEmailLink(); refreshUser()
    return () => { removeEventListener('hashchange', onHash); off() }
  }, [refreshUser])
  useEffect(() => { try { localStorage.setItem('pc_cart', JSON.stringify(cart)) } catch {} }, [cart])

  const addToCart = p => {
    if (cart.some(c => c.id === p.id)) return toast('Already in your cart')
    setCart([...cart, p]); toast('Added to cart')
  }
  const close = v => { ask.resolve(v); setAsk(null) }
  const [a, b, c] = [route.parts[0] || '', route.parts[1], route.parts[2]]

  const isAdmin = user?.role === 'admin'
  const links = site?.event_open || isAdmin ? [...LINKS.slice(0, 2), ['/event', 'Eid Games'], ...LINKS.slice(2)] : LINKS
  const hidden = !GAMES_MODE && site && !site.launch_open && !isAdmin && !['admin', 'login', 'forgot', 'reset'].includes(a)
  let page
  if (!site || !ready) page = <Spinner />
  else if (GAMES_MODE) page = ['login', 'register', 'forgot', 'reset'].includes(a) ? <AuthPage key={a} mode={a} /> : <Event />
  else if (hidden) page = <Teaser site={site} />
  else if (a === '') page = <Home />
  else if (['shop', 'designs', 'featured', 'new', 'best', 'free'].includes(a)) page = <Shop key={a + route.params} view={a} params={route.params} />
  else if (a === 'event') page = <Event />
  else if (a === 'categories') page = <Categories />
  else if (a === 'product') page = <Product key={b} id={b} />
  else if (a === 'cart') page = <Cart />
  else if (a === 'about' || a === 'contact') page = <Info key={a} page={a} />
  else if (['login', 'register', 'forgot', 'reset'].includes(a)) page = <AuthPage key={a} mode={a} />
  else if (['account', 'orders', 'downloads', 'settings'].includes(a)) page = <Account tab={a} />
  else if (a === 'order') page = <OrderPage key={b} id={b} />
  else page = <div className="p-6"><Empty>Page not found. <a className="font-semibold text-electric" href="#/">Go home</a></Empty></div>

  return (
    <Ctx.Provider value={{ site, user, ready, cart, setCart, addToCart, toast, confirm, refreshUser, refreshSite }}>
      {!configured && <p className="bg-amber-100 px-4 py-2 text-center text-xs font-semibold text-amber-900">Preview mode: the database is not connected yet.</p>}
      {isAdmin && site && !site.launch_open && a !== 'admin' && <p className="bg-navy px-4 py-2 text-center text-xs font-semibold text-cyan">Visitors currently see the opening-soon page. Only you (admin) can see the full website. Open it to everyone in Admin → Website Settings.</p>}
      {a === 'admin' ? <Admin section={b} arg={c} /> : GAMES_MODE ? <GamesShell user={user}>{page}</GamesShell> : hidden || !site || !ready ? <div className="min-h-screen">{page}</div> : <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
            <button aria-label="Menu" aria-expanded={menu} className="lg:hidden" onClick={() => setMenu(!menu)}>{menu ? <FiX size={24} /> : <FiMenu size={24} />}</button>
            <Logo />
            <nav className="ml-4 hidden flex-1 gap-4 text-sm font-medium lg:flex">{links.slice(1).map(([h, l]) => <a key={h} href={'#' + h} className="whitespace-nowrap text-slate-600 hover:text-electric">{l}</a>)}</nav>
            <div className="ml-auto flex items-center gap-1">
              <a href="#/cart" aria-label={`Cart, ${cart.length} items`} className="relative p-2"><FiShoppingCart size={21} />{cart.length > 0 && <span className="absolute right-0 top-0 flex size-4 items-center justify-center rounded-full bg-electric text-[10px] font-bold text-white">{cart.length}</span>}</a>
              <a href={user ? '#/account' : '#/login'} aria-label={user ? 'My account' : 'Log in'} className="p-2"><FiUser size={21} /></a>
              {user?.role === 'admin' && <a href="#/admin" className={primary + ' !px-3 !py-1.5'}>Admin</a>}
            </div>
          </div>
          {menu && <nav className="grid grid-cols-2 gap-1 border-t border-slate-100 p-3 lg:hidden">{[...links, user ? ['/account', 'My Account'] : ['/login', 'Log in'], user ? ['/downloads', 'My Downloads'] : ['/register', 'Register']].map(([h, l]) => <a key={h} href={'#' + h} onClick={() => setMenu(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-slate-100">{l}</a>)}</nav>}
        </header>
        <main className="flex-1">{page}</main>
        <footer className="mt-10 bg-navy text-slate-300 print:hidden">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3">
            <div><Logo light /><p className="mt-2 text-sm text-cyan">Design. Create. Sell.</p></div>
            <div className="grid grid-cols-2 gap-2 text-sm">{links.map(([h, l]) => <a key={h} href={'#' + h} className="hover:text-white">{l}</a>)}</div>
            <p className="text-sm">Ready-made graphic designs. Payments by bKash, Nagad or bank transfer are verified manually.</p>
          </div>
          <p className="border-t border-white/10 py-4 text-center text-xs">© {new Date().getFullYear()} PixelCraft</p>
        </footer>
      </div>}
      {site?.whatsapp && a !== 'admin' && <WhatsApp site={site} />}
      <div aria-live="polite" className="fixed inset-x-3 bottom-3 z-50 space-y-2 sm:left-auto sm:w-80">{toasts.map(t => <p key={t.id} className={'rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ' + (t.bad ? 'bg-red-600' : 'bg-navy')}>{t.text}</p>)}</div>
      {ask && <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div className={card + ' w-full max-w-sm p-5'}><p className="text-sm text-navy">{ask.text}</p><div className="mt-4 flex justify-end gap-2"><button className={ghost} onClick={() => close(false)}>Cancel</button><button className={primary} onClick={() => close(true)}>Confirm</button></div></div></div>}
    </Ctx.Provider>
  )
}

function GamesShell({ user, children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
          <Logo /><span className="rounded-full bg-electric/10 px-3 py-1 text-xs font-bold text-electric">Game Zone</span>
          <div className="ml-auto flex items-center gap-2 text-sm font-semibold">
            {user ? <><span className="hidden text-slate-500 sm:inline">{user.full_name || user.email}</span><button className={ghost + ' !py-1.5'} onClick={() => auth.logout()}>Log out</button></> : <><a href="#/login" className={ghost + ' !py-1.5'}>Log in</a><a href="#/register" className={primary + ' !py-1.5'}>Register</a></>}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-navy py-6 text-center text-xs text-slate-300"><p className="font-semibold text-cyan">Sponsored by Barakah Sports And Welfare</p><p className="mt-1">© {new Date().getFullYear()} PixelCraft</p></footer>
    </div>
  )
}

function WhatsApp({ site }) {
  const d = site.whatsapp.replace(/\D/g, '')
  const num = d.startsWith('880') ? d : d.startsWith('0') ? '88' + d : d
  const text = encodeURIComponent('আসসালামু আলাইকুম, PixelCraft সম্পর্কে জানতে চাই।')
  return (
    <a href={`https://wa.me/${num}?text=${text}`} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-full bg-[#25D366] py-2.5 pl-3 pr-4 text-sm font-bold text-white shadow-xl shadow-black/30 print:hidden">
      <FaWhatsapp size={26} />
      <span className="leading-tight">Chat with us<span className="block text-[10px] font-medium opacity-90">{site.whatsapp_online ? '● We are online now' : 'We reply when available'}</span></span>
    </a>
  )
}

function Teaser({ site }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-navy px-5 py-12 text-center text-white">
      <div className="absolute -right-24 -top-24 size-96 rounded-full bg-electric/50 blur-3xl" />
      <div className="absolute -bottom-32 -left-20 size-96 rounded-full bg-cyan/25 blur-3xl" />
      <div className="relative flex max-w-2xl flex-col items-center">
        <Logo light />
        <p className="mt-10 text-sm font-bold uppercase tracking-[0.25em] text-cyan">Design. Create. Sell.</p>
        <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-6xl">{site.launch_title}</h1>
        <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-slate-200 sm:text-xl">{site.launch_message}</p>
        {site.launch_sponsor && <p className="mt-10 rounded-full border border-cyan/40 bg-white/5 px-5 py-2 text-sm font-semibold text-cyan">{site.launch_sponsor}</p>}
        <a href="#/admin" className="mt-14 text-xs text-slate-500 hover:text-slate-300">Admin login</a>
      </div>
    </div>
  )
}

function jwtSub(t) { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub } catch { return null } }

createRoot(document.getElementById('root')).render(<App />)
