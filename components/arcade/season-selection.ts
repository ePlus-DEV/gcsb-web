import type { ArcadeApiResponse } from "./model"

export type SeasonOption = { id: string; name: string; status: string; queryEnabled: boolean; tiers: Array<{points:number; league:string}> }
export const SEASON_PREFERENCE_KEY = "eplus-arcade-selected-season-v1"
const HUB_SEASONS_URL = "https://hub.eplus.dev/api/arcade/seasons"
export const AUTO_SEASON = ""

export type SeasonCatalog = { options: SeasonOption[]; defaultId: string; historyDisabled?: boolean }

export async function loadArcadeSeasons(signal: AbortSignal): Promise<SeasonCatalog> {
  const response = await fetch(HUB_SEASONS_URL, { signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]), cache: "no-store" })
  if (!response.ok) throw new Error("Season catalog unavailable")
  const data: unknown = await response.json()
  const catalog = parseCatalog(data)
  if (catalog.options.length < 2) return catalog
  // Don't hold automatic widget scoring behind a slow Firebase request.
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const enabled = await Promise.race([
      import("./program-countdown").then(module => module.webSeasonHistoryEnabled()).catch(() => false),
      new Promise<boolean>(resolve => { timer = setTimeout(() => resolve(false), 4000) }),
    ])
    return applyHistoryPolicy(catalog, enabled)
  } finally {
    clearTimeout(timer)
  }
}

export function applyHistoryPolicy(catalog: SeasonCatalog, enabled: boolean): SeasonCatalog {
  if (enabled) return catalog
  return { ...catalog, historyDisabled: true, options: catalog.options.filter(s => s.id === catalog.defaultId) }
}

export function parseCatalog(data: unknown): SeasonCatalog {
  if (!data || typeof data !== "object" || !Array.isArray((data as {seasons?:unknown}).seasons)) throw new Error("Invalid season catalog")
  const seen = new Set<string>()
  const options = ((data as {seasons:unknown[]}).seasons).filter((item): item is SeasonOption => {
    if (!item || typeof item !== "object") return false
    const value = item as Record<string,unknown>
    if (typeof value.id !== "string" || !value.id || seen.has(value.id) ||
        typeof value.name !== "string" || value.visible === false ||
        value.status === "scheduled" || value.queryEnabled !== true) return false
    // Older Hub versions expose provisional records from before tracking started.
    if (/^2025(?:-|$)/.test(value.id)) return false
    seen.add(value.id)
    return true
  }).map(item => ({ id: item.id, name: item.name, status: item.status, queryEnabled: item.queryEnabled, tiers: Array.isArray(item.tiers) ? item.tiers : [] }))
  const id = (data as {defaultSeasonId?: unknown}).defaultSeasonId
  return { options, defaultId: options.find(s => s.id === id)?.id ||
    options.find(s => s.status === "active")?.id || options[0]?.id || "" }
}

export function resolveChoice(catalog: SeasonCatalog, pin: string) {
  return catalog.options.length > 1 && catalog.options.some(s => s.id === pin) ? pin : AUTO_SEASON
}

export function storedSeasonChoice(): string {
  try { return window.localStorage.getItem(SEASON_PREFERENCE_KEY) ?? AUTO_SEASON } catch { return AUTO_SEASON }
}

export function persistSeasonChoice(season: string): void {
  try { window.localStorage.setItem(SEASON_PREFERENCE_KEY, season) } catch { /* private browsing */ }
}

export function resultMatchesSeason(result: ArcadeApiResponse, season: string): boolean {
  if (!season) return true
  // Legacy payloads without a season are only compatible with 2026.
  return result.season?.id === season || (!result.season?.id && season === "2026")
}

export function seasonSnapshotKey(profileUrl: string, season: string): string {
  return "eplus-arcade-season-snapshot-v1:" + encodeURIComponent(profileUrl.toLowerCase()) + ":" + encodeURIComponent(season)
}

export function saveSeasonSnapshot(profileUrl: string, result: ArcadeApiResponse): void {
  const season = result.season?.id || "2026"
  try { window.localStorage.setItem(seasonSnapshotKey(profileUrl, season), JSON.stringify({profileUrl,result})) } catch { /* optional persistence */ }
}

export function loadSeasonSnapshot(profileUrl: string, season: string): ArcadeApiResponse | null {
  if (!season) return null
  try {
    const raw = window.localStorage.getItem(seasonSnapshotKey(profileUrl,season))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object") return null
    const result = (parsed as {result?: ArcadeApiResponse}).result
    return result && resultMatchesSeason(result,season) ? result : null
  } catch { return null }
}
