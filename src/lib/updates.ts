export const CURRENT_VERSION = '1.0.32'
const REPO_RELEASES_API = 'https://api.github.com/repos/noobcoder1982/dotspace/releases/latest'

export interface UpdateCheckResult {
  hasUpdate: boolean
  latestVersion: string
  releaseUrl: string
  xpiUrl: string | null
  notes: string
  publishedAt: string | null
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

export async function checkForUpdates(): Promise<UpdateCheckResult> {
  const res = await fetch(REPO_RELEASES_API, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`GitHub check failed (${res.status})`)
  const data = (await res.json()) as {
    tag_name?: string
    html_url?: string
    body?: string
    published_at?: string
    assets?: Array<{ name?: string; browser_download_url?: string }>
  }
  const latest = (data.tag_name || CURRENT_VERSION).replace(/^v/i, '')
  const xpiAsset = data.assets?.find((a) => a.name?.endsWith('.xpi'))
  return {
    hasUpdate: compareSemver(latest, CURRENT_VERSION) > 0,
    latestVersion: latest,
    releaseUrl: data.html_url || 'https://github.com/noobcoder1982/dotspace/releases',
    xpiUrl: xpiAsset?.browser_download_url ?? null,
    notes: data.body?.trim() || '',
    publishedAt: data.published_at ?? null,
  }
}
