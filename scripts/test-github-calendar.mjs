import assert from 'node:assert/strict'
import { parseCalendar } from '../app/api/medina/github/calendar.ts'
const tags = Array.from({ length:365 }, (_,i) => {
  const d = new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10)
  return `<td class="ContributionCalendar-day" data-level="${i%5}" data-date="${d}">`
})
const g = parseCalendar([...tags].reverse().join(''))
assert.equal(g.weeks.flat().filter(Boolean).length,365)
assert.equal(g.through,'2026-12-31')
assert.equal(g.weeks.flat().find(Boolean).date,'2026-01-01')
assert.throws(()=>parseCalendar(''))
assert.throws(()=>parseCalendar(tags.slice(1,200).join('')))
assert.throws(()=>parseCalendar(tags.filter((_,i)=>i!==100).join('')))
console.log('parser validation: 6 assertions passed')
