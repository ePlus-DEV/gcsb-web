/** Choose deadlines independently; never reuse Arcade's seasonal estimate for Facilitator. */
export type CountdownProgramId = "facilitator" | "arcade"
export type DeadlineSource = "estimate" | "env" | "remote" | "hub" | "season-fallback" | "unconfigured"
export type ResolvedDeadline = {
  deadline: string | null
  source: DeadlineSource
}

/** Require an absolute ISO timestamp, so server and browser timezones agree. */
export function validatedDeadline(value: string | null | undefined): string | null {
  const candidate = value?.trim() ?? ""
  if (!/^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.test(candidate)) {
    return null
  }
  const date = candidate.slice(0, 10)
  if (new Date(date + "T00:00:00Z").toISOString().slice(0, 10) !== date) return null
  return Number.isFinite(Date.parse(candidate)) ? candidate : null
}

export function initialDeadline(
  program: CountdownProgramId,
  explicit: string | null | undefined,
  arcadeSeasonDeadline: string,
): ResolvedDeadline {
  const configured = validatedDeadline(explicit)
  if (configured) return { deadline: configured, source: "env" }

  // The season-end estimate is an Arcade-only fallback, never a confirmed
  // Facilitator deadline. A missing Facilitator value is visibly unconfigured.
  if (program === "facilitator") {
    return { deadline: null, source: "unconfigured" }
  }

  const season = validatedDeadline(arcadeSeasonDeadline)
  return season
    ? { deadline: season, source: "season-fallback" }
    : { deadline: null, source: "unconfigured" }
}

export function resolvedRemoteDeadline(
  initial: ResolvedDeadline,
  remoteValue: string,
  remoteSource: string | undefined,
): ResolvedDeadline {
  // Firebase's "default" and "static" values must not masquerade as a
  // separately configured remote deadline.
  if (remoteSource !== "remote") return initial
  const configured = validatedDeadline(remoteValue)
  return configured ? { deadline: configured, source: "remote" } : initial
}

/** Preserve production precedence: real Remote Config, explicit env, then Hub/legacy fallback. */
export function preferredArcadeDeadline(
  configured: ResolvedDeadline,
  hub: ResolvedDeadline | null,
): ResolvedDeadline {
  if (configured.source === "remote" || configured.source === "env") return configured
  return hub ?? configured
}

export type HubSchedule = ResolvedDeadline & { starts: string[] }

// Display only. Neither the scoring window nor profile access depends on this estimate.
export const ESTIMATED_ARCADE_START = "2027-01-05T00:00:00+05:30"

export function arcadeTarget(
  configured: ResolvedDeadline,
  hub: HubSchedule | null,
  remoteStart: string | null | undefined,
  now: number,
): ResolvedDeadline & { upcoming?: boolean } {
  const start = hub?.starts.find(value => Date.parse(value) > now)
  if (start) return { deadline: start, source: "hub", upcoming: true }
  const remote = validatedDeadline(remoteStart)
  if (remote && Date.parse(remote) > now) {
    return { deadline: remote, source: "remote", upcoming: true }
  }
  // An expired override must not suppress the new active season.
  const preferred = preferredArcadeDeadline(configured, hub)
  for (const target of [preferred, hub]) {
    if (target?.deadline && Date.parse(target.deadline) > now) {
      return { deadline: target.deadline, source: target.source }
    }
  }
  if (now < Date.parse(ESTIMATED_ARCADE_START) && !remote && !hub?.starts.length) {
    return { deadline: ESTIMATED_ARCADE_START, source: "estimate", upcoming: true }
  }
  return { deadline: null, source: preferred.source }
}
