export const REFERENCE_SOURCES = {
  all: 'All connected sources',
  web: 'Web',
  youtube: 'YouTube',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  pinterest: 'Pinterest',
  meta: 'Meta Ad Library',
}

export const REFERENCE_FORMATS = { all: 'Video and poster', video: 'Video ads', poster: 'Posters and static ads' }

export function referenceSource(value) {
  const { hostname, pathname } = new URL(value)
  const domain = hostname.replace(/^(www\.|m\.)/, '')
  if (domain === 'youtube.com' || domain === 'youtu.be') return 'youtube'
  if (domain === 'instagram.com') return 'instagram'
  if (domain === 'tiktok.com' || domain === 'vm.tiktok.com') return 'tiktok'
  if (domain === 'pinterest.com' || domain === 'pin.it') return 'pinterest'
  if (domain === 'facebook.com' && pathname.startsWith('/ads/library')) return 'meta'
  return 'web'
}

export function referenceUrl(value) {
  if (typeof value !== 'string' || value.length > 650) throw new Error('Enter a valid public reference URL.')
  let url
  try {
    url = new URL(value.trim())
  } catch {
    throw new Error('Enter a complete public reference URL.')
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || !url.hostname.includes('.')) {
    throw new Error('Use a public website, video, or social post link.')
  }
  if (referenceSource(url.href) === 'youtube') {
    const video = url.hostname === 'youtu.be' || /^\/(shorts|live)\//.test(url.pathname)
      ? url.pathname.split('/').filter(Boolean).at(-1)
      : url.searchParams.get('v')
    if (/^[A-Za-z0-9_-]{11}$/.test(video || '')) return `https://www.youtube.com/watch?v=${video}`
  }
  for (const key of [...url.searchParams.keys()]) {
    if (/^utm_|^(fbclid|gclid|si|igsh)$/i.test(key)) url.searchParams.delete(key)
  }
  url.hash = ''
  if (url.pathname !== '/') url.pathname = url.pathname.replace(/\/+$/, '')
  return url.href
}

export function makeReference({ url, title, publisher = '', notes = '', publishedAt = null, thumbnail = null }) {
  const clean = referenceUrl(url)
  const source = referenceSource(clean)
  const image = typeof thumbnail === 'string' && /^https:\/\/(i\.ytimg\.com|imgs\.search\.brave\.com)\//.test(thumbnail) ? thumbnail : null
  return {
    url: clean,
    title: String(title || '').trim().slice(0, 150) || new URL(clean).hostname,
    publisher: String(publisher).trim().slice(0, 100),
    notes: String(notes).trim().slice(0, 400),
    source,
    publishedAt: typeof publishedAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(publishedAt) &&
      Number.isFinite(Date.parse(publishedAt)) ? new Date(publishedAt).toISOString() : null,
    thumbnail: image,
  }
}
