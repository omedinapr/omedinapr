// Latest EVoricua videos from the channel's public YouTube RSS feed (no API key).
// Cached and regenerated at most once an hour.
export const revalidate = 3600

const FEED = 'https://www.youtube.com/feeds/videos.xml?channel_id=UCqt-5lkwWVne4YhD11FnlQg'
const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

export async function GET() {
  try {
    const res = await fetch(FEED, { next: { revalidate } })
    if (!res.ok) throw new Error(`feed ${res.status}`)
    const xml = await res.text()
    const videos = Array.from(xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g))
      .slice(0, 8)
      .map(([, e]) => ({
        id: e.match(/<yt:videoId>([^<]+)/)?.[1] ?? '',
        title: decode(e.match(/<title>([^<]*)/)?.[1] ?? ''),
        date: (e.match(/<published>([^<]+)/)?.[1] ?? '').slice(0, 10),
      }))
      .filter((v) => /^[\w-]{11}$/.test(v.id))
    return Response.json(
      { videos },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
    )
  } catch {
    return Response.json({ videos: [] }, { status: 502 })
  }
}
