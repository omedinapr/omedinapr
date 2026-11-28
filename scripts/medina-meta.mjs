// Runs before `next build` (npm "prebuild"). Share tags in public/medina/index.html use absolute URLs
// for www.oscarmedina.me; on Vercel preview builds, point them at the branch preview instead so
// link previews (Open Graph / Twitter) work there too. Production builds are left unchanged.
import { readFileSync, writeFileSync } from 'node:fs'

const file = new URL('../public/medina/index.html', import.meta.url)
const host = process.env.VERCEL_ENV === 'preview' && (process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL)
if (host) {
  const html = readFileSync(file, 'utf8').replaceAll('https://www.oscarmedina.me', `https://${host}`)
  writeFileSync(file, html)
  console.log(`medina-meta: share URLs -> https://${host}`)
} else {
  console.log('medina-meta: share URLs stay on https://www.oscarmedina.me')
}
