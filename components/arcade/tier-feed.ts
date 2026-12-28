import { ARCADE_MILESTONES_URL } from "./model"

export const ARCADE_TIER_FEED_STATUS_URL =
  process.env.NEXT_PUBLIC_ARCADE_TIER_FEED_STATUS_URL ??
  "https://raw.githubusercontent.com/hoangsvit/arcade-crawler/main/data/arcade_tier_feed_status.json"

/** The 2026 snapshot can remain on disk after collection closes or moves to another season. */
export function isCurrent2026TierFeed(status: unknown): boolean {
  if (!status || typeof status !== "object") return false
  const value = status as Record<string, unknown>
  return value.seasonId === "2026" && value.status === "updated"
}

export async function loadCurrent2026SlotPayload(signal: AbortSignal): Promise<unknown[] | null> {
  const statusResponse = await fetch(ARCADE_TIER_FEED_STATUS_URL, { cache: "no-store", signal })
  if (!statusResponse.ok || !isCurrent2026TierFeed(await statusResponse.json())) return null

  const response = await fetch(ARCADE_MILESTONES_URL, { cache: "no-store", signal })
  if (!response.ok) return null
  const payload: unknown = await response.json()
  return Array.isArray(payload) ? payload : null
}
