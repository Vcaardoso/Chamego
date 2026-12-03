
export function getSpotifyEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url)

    if (
      parsed.hostname !== 'open.spotify.com' &&
      parsed.hostname !== 'www.open.spotify.com'
    ) {
      return null
    }

    const match = parsed.pathname.match(
      /^\/(track|album|playlist|artist|episode|show)\/([a-zA-Z0-9]+)/
    )

    if (!match) return null

    const [, type, id] = match

    return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`
  } catch {
    return null
  }
}
