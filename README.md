# PixelCraft marketplace
Build: `npm install && npm run build` (output: dist/). Public Supabase key lives in config.json (never put a secret/service key there; the build refuses it).
Database: supabase/schema.sql (already applied to the Britti Supabase project; tables prefixed pc_).
Make an admin: register on the site, then run in Supabase SQL editor:
  update public.pc_profiles set role='admin' where email='YOUR_EMAIL';
Cloudflare Pages: build command `npm run build`, output directory `dist`.
Status: not yet deployed; GitHub repo not yet created; end-to-end flows not tested against the live database.
