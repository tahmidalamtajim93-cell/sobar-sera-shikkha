import { build } from 'esbuild'
import { compile } from 'tailwindcss'
import { readFile, writeFile, readdir, rm, mkdir, cp } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'

const require = createRequire(import.meta.url)
const config = JSON.parse(await readFile('config.json', 'utf8'))
const env = { SUPABASE_URL: process.env.SUPABASE_URL || config.supabaseUrl, SUPABASE_KEY: process.env.SUPABASE_KEY || config.supabaseKey }
if (/service_role|sb_secret_/.test(env.SUPABASE_KEY + safeDecode(env.SUPABASE_KEY))) throw new Error('Refusing to build with a secret key. Use the public (anon/publishable) key.')
function safeDecode(k) { try { return Buffer.from(k.split('.')[1], 'base64').toString() } catch { return '' } }

await rm('dist', { recursive: true, force: true }); await mkdir('dist')
await cp('public', 'dist', { recursive: true })
await build({
  entryPoints: ['src/main.jsx'], bundle: true, minify: true, outfile: 'dist/app.js', jsx: 'automatic', target: 'es2020',
  define: { 'process.env.NODE_ENV': '"production"', 'process.env.APP_MODE': JSON.stringify(process.env.APP_MODE || ''), 'process.env.SUPABASE_URL': JSON.stringify(env.SUPABASE_URL), 'process.env.SUPABASE_KEY': JSON.stringify(env.SUPABASE_KEY) },
})

const sources = await Promise.all((await readdir('src')).filter(f => /\.jsx?$/.test(f)).map(f => readFile('src/' + f, 'utf8')))
const candidates = [...new Set(sources.join('\n').split(/[\s"'`{}<>=;,?]+/).filter(Boolean))]
const compiler = await compile(await readFile('src/styles.css', 'utf8'), {
  base: process.cwd(),
  loadStylesheet: async (id, base) => {
    const file = id === 'tailwindcss' ? require.resolve('tailwindcss/index.css') : path.resolve(base, id)
    return { path: file, base: path.dirname(file), content: await readFile(file, 'utf8') }
  },
})
await writeFile('dist/app.css', compiler.build(candidates))
console.log('Built dist/ ' + (env.SUPABASE_URL ? 'with database' : 'in preview mode'))
