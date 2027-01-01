// Only intensity levels already visible on the public GitHub contribution calendar.
// Never require a token or expose the names or contents of private repositories.
import { parseCalendar } from './calendar'

export const revalidate = 3600
const URL = 'https://github.com/users/omedinapr/contributions'

export async function GET() {
  try {
    const res = await fetch(URL, { headers: { 'User-Agent': 'Mozilla/5.0 (oscarmedina.me)' }, next: { revalidate } })
    if (!res.ok) throw new Error('github unavailable')
    const calendar = parseCalendar(await res.text())
    return Response.json(calendar, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    })
  } catch {
    return Response.json({ error: 'Public contribution calendar unavailable' }, { status: 502 })
  }
}
