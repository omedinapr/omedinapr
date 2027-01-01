export type Day = { date: string; level: number }
export type Calendar = { weeks: (Day | null)[][]; through: string }

const DAY = 86400000
export function parseCalendar(html: string): Calendar {
  const days = new Map<string, Day>()
  for (const [tag] of Array.from(html.matchAll(/<td\b[^>]*>/gi))) {
    const date = tag.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1]
    const level = tag.match(/\bdata-level="([0-4])"/)?.[1]
    if (!date || level === undefined || !tag.includes('ContributionCalendar-day')) continue
    const ms = Date.parse(date + 'T00:00:00Z')
    if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,10) !== date) continue
    days.set(date, { date, level: Number(level) })
  }
  const dates = Array.from(days.keys()).sort()
  if (dates.length < 300 || dates.length > 380) throw new Error('incomplete contribution calendar')
  const first = Date.parse(dates[0] + 'T00:00:00Z')
  const last = Date.parse(dates[dates.length - 1] + 'T00:00:00Z')
  if ((last-first)/DAY + 1 !== dates.length) throw new Error('non-contiguous calendar')
  const sunday = first - new Date(first).getUTCDay()*DAY
  const count = Math.floor((last-sunday)/(7*DAY))+1
  const weeks = Array.from({length:count}, () => Array<Day|null>(7).fill(null))
  for (const date of dates) {
    const n = Math.round((Date.parse(date+'T00:00:00Z')-sunday)/DAY)
    weeks[Math.floor(n/7)][n%7] = days.get(date)!
  }
  return { weeks, through: dates[dates.length-1] }
}
