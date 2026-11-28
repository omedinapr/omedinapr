// Public GitHub contribution calendar for @omedinapr, read from the public profile page (no token).
// Cached and regenerated at most once an hour.
export const revalidate = 3600

const URL = 'https://github.com/users/omedinapr/contributions'

export async function GET() {
  try {
    const res = await fetch(URL, { headers: { 'User-Agent': 'Mozilla/5.0 (oscarmedina.me)' }, next: { revalidate } })
    if (!res.ok) throw new Error(`github ${res.status}`)
    const html = await res.text()
    const counts = new Map<string, number>()
    for (const m of Array.from(html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)/g))) {
      const text = m[2].trim()
      counts.set(m[1], /^No /.test(text) ? 0 : parseInt((text.match(/^([\d,]+)/)?.[1] ?? '0').replace(/,/g, ''), 10))
    }
    const weeks: number[][] = []
    for (const m of Array.from(html.matchAll(/<td[^>]*data-date="[^"]+"[^>]*id="(contribution-day-component-(\d+)-(\d+))"/g))) {
      const row = Number(m[2])
      const col = Number(m[3])
      if (!weeks[col]) weeks[col] = [0, 0, 0, 0, 0, 0, 0]
      weeks[col][row] = counts.get(m[1]) ?? 0
    }
    const filled = Array.from({ length: weeks.length }, (_, i) => weeks[i] ?? [0, 0, 0, 0, 0, 0, 0])
    const total = filled.flat().reduce((a, b) => a + b, 0)
    if (!filled.length) throw new Error('no calendar')
    return Response.json(
      { total, weeks: filled },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
    )
  } catch {
    return Response.json({ total: 0, weeks: [] }, { status: 502 })
  }
}
