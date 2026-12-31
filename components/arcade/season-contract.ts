/** Additive types shared by score responses and the public Hub registry. */
export type ArcadeSeasonMetadata = {
  scoringRules?: { firstOnly: boolean; skillGroup: number; skillAward: number }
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
export const LEGACY_ARCADE_DEADLINE = "2026-12-25T23:59:59+05:30"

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

/** Hub publishes a civil date, not UTC. Resolve midnight in the season's zone. */
function seasonMidnight(day: string, zone: string): string | null {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !zone) return null
  const stamp = day + "T00:00:00"
  const utc = Date.parse(stamp + "Z")
  if (!Number.isFinite(utc) || new Date(utc).toISOString().slice(0, 10) !== day) return null
  if (/^[+-](?:0\d|1[0-3]):[0-5]\d$|^[+-]14:00$/.test(zone)) return stamp + zone

  try {
    const format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, timeZoneName: "longOffset",
    })
    // Recheck the offset at local midnight in case of a daylight-saving change.
    let instant = utc
    for (let i = 0; i < 3; i++) {
      const label = format.formatToParts(instant).find(part => part.type === "timeZoneName")?.value
      const candidate = stamp + (label === "GMT" ? "Z" : label?.slice(3))
      const next = Date.parse(candidate)
      if (next === instant) return candidate
      instant = next
    }
  } catch {
    // Ignore an invalid source zone instead of using the browser's timezone.
  }
  return null
}

export function scheduledStarts(seasons: unknown[]): string[] {
  const starts: string[] = []
  for (const item of seasons) {
    if (!item || typeof item !== "object") continue
    const season = item as Partial<ArcadeSeasonMetadata>
    if (season.status !== "scheduled" || season.visible !== true ||
        typeof season.startsAt !== "string" || typeof season.timezone !== "string") continue
    const start = seasonMidnight(season.startsAt, season.timezone)
    if (start && !(season.endsAt && season.endsAt < season.startsAt)) starts.push(start)
  }
  return starts.sort((a, b) => Date.parse(a) - Date.parse(b))
}
