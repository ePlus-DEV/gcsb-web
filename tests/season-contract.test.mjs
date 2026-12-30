import assert from "node:assert/strict"
import test from "node:test"
import { evaluateTypeScript, readRepoFile } from "./helpers/typescript-source.mjs"

const { hubSeasonDeadline, LEGACY_ARCADE_DEADLINE } = evaluateTypeScript(readRepoFile("components/arcade/season-contract.ts"))

const season2026 = {
  id: "2026", status: "ended", endsAtTimestamp: LEGACY_ARCADE_DEADLINE, queryEnabled: true,
}
const period1 = {
  id: "2027-s1", status: "active", endsAtTimestamp: "2027-06-20T23:59:59+07:00", queryEnabled: true,
}
const period2 = {
  id: "2027-s2", status: "active", endsAtTimestamp: "2027-12-20T23:59:59+07:00", queryEnabled: true,
}

test("transition gap keeps the completed season deadline rather than inventing another", () => {
  assert.equal(LEGACY_ARCADE_DEADLINE, "2026-12-25T23:59:59+05:30")
  assert.equal(new Date(LEGACY_ARCADE_DEADLINE).toISOString(), "2026-12-25T18:29:59.000Z")
  assert.equal(hubSeasonDeadline({
    activeSeasonId: null, defaultSeasonId: "2026",
    seasons: [season2026, { ...period1, status: "scheduled" }],
  }), LEGACY_ARCADE_DEADLINE)
  assert.equal(hubSeasonDeadline({ activeSeasonId: null, defaultSeasonId: null, seasons: [] }), null)
})

test("two seasons in the same year follow only the confirmed Hub selection", () => {
  assert.equal(hubSeasonDeadline({
    activeSeasonId: period1.id, defaultSeasonId: period1.id, seasons: [season2026, period1],
  }), period1.endsAtTimestamp)
  assert.equal(hubSeasonDeadline({
    activeSeasonId: period2.id, defaultSeasonId: period2.id, seasons: [season2026, { ...period1, status: "ended" }, period2],
  }), period2.endsAtTimestamp)
})

test("unknown, paused, scheduled and malformed states do not start a countdown", () => {
  for (const entry of [
    { ...period1, status: "paused" },
    { ...period1, status: "scheduled" },
    { ...period1, endsAtTimestamp: "2027-06-20" },
  ]) {
    assert.equal(hubSeasonDeadline({ activeSeasonId: period1.id, defaultSeasonId: period1.id, seasons: [entry] }), null)
  }
  assert.equal(hubSeasonDeadline({ activeSeasonId: "unknown", seasons: [season2026] }), null)
})

const { scheduledStarts } = evaluateTypeScript(readRepoFile("components/arcade/season-contract.ts"))
const { arcadeTarget } = evaluateTypeScript(readRepoFile("components/arcade/countdown-deadline.ts"))
const scheduled = { status: "scheduled", visible: true, startsAt: "2027-01-05", timezone: "+05:30" }

test("select future starts in chronological order at source midnight, independent of query access", () => {
  assert.deepEqual(scheduledStarts([
    { ...scheduled, startsAt: "2027-07-01", timezone: "America/New_York" },
    { ...scheduled, queryEnabled: false },
    { ...scheduled, visible: false }, { ...scheduled, status: "paused" },
    { ...scheduled, timezone: "invalid" }, { ...scheduled, startsAt: "2027-02-30" }, null,
  ]), ["2027-01-05T00:00:00+05:30", "2027-07-01T00:00:00-04:00"])
})

test("launch outranks stale deadlines and rolls over without exposing an old end time", () => {
  const remote = { deadline: LEGACY_ARCADE_DEADLINE, source: "remote" }
  const starts = scheduledStarts([scheduled])
  const launch = Date.parse("2027-01-04T18:30:00Z")
  const hub = { starts, source: "hub", deadline: null }
  const later = "2027-02-01T00:00:00Z"
  assert.deepEqual(arcadeTarget(remote, hub, later, launch - 1),
    { deadline: starts[0], source: "hub", upcoming: true })
  assert.equal(arcadeTarget(remote, hub, null, launch).deadline, null)
  assert.equal(arcadeTarget(remote, { ...hub, deadline: later }, null, launch).deadline, later)
  assert.equal(arcadeTarget(remote, null, later, launch).upcoming, true)
  for (const value of [later.slice(0, 10), "2027-02-30T00:00:00Z", starts[0], null]) {
    assert.equal(arcadeTarget(remote, null, value, launch).deadline, null)
  }
})

test("January 5 estimate is display-only, superseded by confirmed dates and expires at source midnight", () => {
  const stale = { deadline: LEGACY_ARCADE_DEADLINE, source: "remote" }
  const hub = { source: "hub", starts: [], deadline: null }
  const cutoff = Date.parse("2027-01-04T18:30:00Z")
  const later = "2027-01-09T00:00:00+05:30"
  for (const registry of [null, hub]) {
    assert.deepEqual(arcadeTarget(stale, registry, null, cutoff - 1), {
      deadline: "2027-01-05T00:00:00+05:30", source: "estimate", upcoming: true,
    })
    assert.equal(arcadeTarget(stale, registry, null, cutoff).deadline, null)
    assert.equal(arcadeTarget(stale, registry, null, cutoff + 365 * 86400000).deadline, null)
  }
  assert.equal(arcadeTarget(stale, hub, later, cutoff - 1).source, "remote")
  assert.equal(arcadeTarget(stale, { ...hub, starts: [later] }, null, cutoff - 1).source, "hub")
  assert.equal(arcadeTarget(stale, { ...hub, deadline: later }, null, cutoff - 1).deadline, later)
  assert.equal(arcadeTarget(stale, hub, "2027-01-02T00:00:00Z", cutoff - 1).deadline, null)
})
