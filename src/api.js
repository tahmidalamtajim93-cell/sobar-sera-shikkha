// Minimal Supabase client (auth, REST, storage). Only the public key is ever used here.
export const URL_ = process.env.SUPABASE_URL
const KEY = process.env.SUPABASE_KEY
export const configured = Boolean(URL_ && KEY)

const SKEY = 'pc_session'
let session = null
try { session = JSON.parse(localStorage.getItem(SKEY)) } catch {}
const listeners = new Set()
export const onSession = fn => (listeners.add(fn), () => listeners.delete(fn))
export const getSession = () => session
function setSession(s) {
  session = s?.access_token ? { ...s, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + Number(s.expires_in || 3600) } : null
  try { session ? localStorage.setItem(SKEY, JSON.stringify(session)) : localStorage.removeItem(SKEY) } catch {}
  listeners.forEach(f => f(session))
}

async function raw(path, { method = 'GET', body, headers = {}, token } = {}) {
  if (!configured) throw new Error('The database is not connected yet.')
  const isFile = typeof Blob !== 'undefined' && body instanceof Blob
  let res
  try {
    res = await fetch(URL_ + path, {
      method,
      headers: { apikey: KEY, ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(body && !isFile ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? (isFile ? body : JSON.stringify(body)) : undefined,
    })
  } catch { throw new Error('Network problem. Check your connection and try again.') }
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!res.ok) throw new Error(data?.message || data?.msg || data?.error_description || data?.error || 'Request failed (' + res.status + ')')
  return data
}

let refreshing = null
async function token() {
  if (!session) return null
  if (session.expires_at - 60 < Date.now() / 1000) {
    refreshing ||= raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token } })
      .then(setSession).catch(() => setSession(null)).finally(() => { refreshing = null })
    await refreshing
  }
  return session?.access_token || null
}
const req = async (path, o = {}) => raw(path, { ...o, token: await token() })

export const db = {
  list: (table, query = 'select=*') => req(`/rest/v1/${table}?${query}`),
  insert: (table, row) => req(`/rest/v1/${table}`, { method: 'POST', body: row, headers: { Prefer: 'return=representation' } }),
  update: async (table, query, row) => {
    const r = await req(`/rest/v1/${table}?${query}`, { method: 'PATCH', body: row, headers: { Prefer: 'return=representation' } })
    if (!r.length) throw new Error('Nothing was updated. You may not have permission.')
    return r
  },
  upsert: (table, row, conflict) => req(`/rest/v1/${table}?on_conflict=${conflict}`, { method: 'POST', body: row, headers: { Prefer: 'resolution=merge-duplicates,return=representation' } }),
  remove: (table, query) => req(`/rest/v1/${table}?${query}`, { method: 'DELETE' }),
  rpc: (fn, args) => req(`/rest/v1/rpc/${fn}`, { method: 'POST', body: args }),
}

export const auth = {
  async login(email, password) { setSession(await raw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } })) },
  async register(email, password, full_name) {
    const r = await raw('/auth/v1/signup?redirect_to=' + encodeURIComponent(location.origin), { method: 'POST', body: { email, password, data: { full_name } } })
    if (r?.access_token) setSession(r)
    return Boolean(r?.access_token)
  },
  recover: email => raw('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin), { method: 'POST', body: { email } }),
  setPassword: password => req('/auth/v1/user', { method: 'PUT', body: { password } }),
  async logout() { try { await req('/auth/v1/logout', { method: 'POST' }) } catch {} setSession(null) },
  // Handles the links Supabase emails (signup confirmation / password reset).
  fromEmailLink() {
    if (!location.hash.startsWith('#access_token') && !location.hash.startsWith('#error')) return
    const p = new URLSearchParams(location.hash.slice(1))
    if (p.get('access_token')) setSession(Object.fromEntries(p))
    location.hash = p.get('type') === 'recovery' ? '#/reset' : p.get('error') ? '#/login' : '#/account'
  },
}

export const storage = {
  async upload(bucket, path, file) {
    await req(`/storage/v1/object/${bucket}/${path}`, { method: 'POST', body: file, headers: { 'Content-Type': file.type || 'application/octet-stream' } })
    return path
  },
  publicUrl: (bucket, path) => `${URL_}/storage/v1/object/public/${bucket}/${path}`,
  remove: (bucket, paths) => req(`/storage/v1/object/${bucket}`, { method: 'DELETE', body: { prefixes: paths } }),
  async signedUrl(path, name) {
    const r = await req(`/storage/v1/object/sign/pc-files/${path}`, { method: 'POST', body: { expiresIn: 60 } })
    return `${URL_}/storage/v1${r.signedURL}&download=${encodeURIComponent(name)}`
  },
}
