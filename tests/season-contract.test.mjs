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
  assert.equal(LEGACY_ARCADE_DEADLINE, "2026-12-25T23:59:59+05:00")
  assert.equal(new Date(LEGACY_ARCADE_DEADLINE).toISOString(), "2026-12-25T18:59:59.000Z")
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
