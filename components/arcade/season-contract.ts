/** Additive types shared by score responses and the public Hub registry. */
export type ArcadeSeasonMetadata = {
  id: string
  name: string
  startsAt: string
  endsAt: string
  endsAtTimestamp: string
  timezone: string
  status: "scheduled" | "active" | "ended" | "paused"
  earningOpen: boolean
  queryEnabled: boolean
  visible: boolean
  rulesetStatus: string
  tiers: Array<{ points: number; league: string }>
}

/** The only known fallback; never generate a new season from the calendar. */
export const LEGACY_ARCADE_DEADLINE = "2026-12-25T23:59:59+07:00"

/** Extract only a confirmed active or historical deadline; null means no timer. */
export function hubSeasonDeadline(registry: unknown): string | null {
  if (!registry || typeof registry !== "object") return null
  const value = registry as {
    activeSeasonId?: unknown
    defaultSeasonId?: unknown
    seasons?: unknown
  }
  if (!Array.isArray(value.seasons)) return null

  const selectedId = value.activeSeasonId ?? value.defaultSeasonId
  if (typeof selectedId !== "string") return null
  const season = value.seasons.find((entry): entry is ArcadeSeasonMetadata =>
    Boolean(entry && typeof entry === "object" && entry.id === selectedId),
  )
  if (!season || (season.status !== "active" && season.status !== "ended")) return null
  const deadline = season.endsAtTimestamp
  if (typeof deadline !== "string" || !/(?:Z|[+-]\d{2}:\d{2})$/.test(deadline)) return null
  return Number.isFinite(Date.parse(deadline)) ? deadline : null
}
