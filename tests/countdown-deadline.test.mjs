import assert from "node:assert/strict"
import test from "node:test"
import { evaluateTypeScript, readRepoFile } from "./helpers/typescript-source.mjs"

const {
  validatedDeadline,
  initialDeadline,
  resolvedRemoteDeadline,
  preferredArcadeDeadline,
} = evaluateTypeScript(readRepoFile("components/arcade/countdown-deadline.ts"))

const arcade = "2026-12-25T23:59:59+05:30"
const facilitator = "2026-09-14T23:59:59+05:30"

test("Firebase console dates are independent: Facilitator Sep 14, Arcade Dec 25", () => {
  assert.deepEqual(initialDeadline("facilitator", facilitator, arcade), {
    deadline: facilitator, source: "env",
  })
  assert.deepEqual(initialDeadline("arcade", arcade, arcade), {
    deadline: arcade, source: "env",
  })
  assert.notEqual(Date.parse(facilitator), Date.parse(arcade))
})

test("missing, blank or invalid Facilitator setting never inherits Arcade fallback", () => {
  for (const missing of [null, undefined, "", "   ", "invalid", "2026-09-14"]) {
    assert.deepEqual(initialDeadline("facilitator", missing, arcade), {
      deadline: null, source: "unconfigured",
    })
  }
  assert.deepEqual(initialDeadline("arcade", "", arcade), {
    deadline: arcade, source: "season-fallback",
  })
})

test("Firebase remote values override only the matching program, including past dates", () => {
  const missingFacilitator = initialDeadline("facilitator", "", arcade)
  const localArcade = initialDeadline("arcade", "", arcade)
  assert.deepEqual(
    resolvedRemoteDeadline(missingFacilitator, facilitator, "remote"),
    { deadline: facilitator, source: "remote" },
  )
  assert.deepEqual(
    resolvedRemoteDeadline(localArcade, arcade, "remote"),
    { deadline: arcade, source: "remote" },
  )
  assert.deepEqual(
    resolvedRemoteDeadline(missingFacilitator, arcade, "default"),
    missingFacilitator,
  )
  assert.deepEqual(
    resolvedRemoteDeadline(missingFacilitator, facilitator, "static"),
    missingFacilitator,
  )
  assert.deepEqual(
    resolvedRemoteDeadline(missingFacilitator, "invalid", "remote"),
    missingFacilitator,
  )
})

test("deadlines need absolute, valid timestamps with timezone", () => {
  assert.equal(validatedDeadline(facilitator), facilitator)
  assert.equal(validatedDeadline(arcade), arcade)
  assert.equal(validatedDeadline("2026-09-14T23:59:59Z"), "2026-09-14T23:59:59Z")
  for (const invalid of ["tomorrow", "2026-09-14", "", "2026-09-14T23:59:59",
    "2026-09-14T25:00:00+05:30", "2026-09-14T23:59:59+99:30"]) {
    assert.equal(validatedDeadline(invalid), null, invalid)
  }
})

test("missing remote config is not silently relabeled as an Arcade date", () => {
  const ui = readRepoFile("components/arcade/program-countdown.tsx")
  const helper = readRepoFile("components/arcade/countdown-deadline.ts")
  assert.match(ui, /countdown_deadline_facilitator: facilitator\.deadline \?\? ""/)
  assert.match(ui, /countdown_deadline_arcade: arcade\.deadline \?\? ""/)
  assert.match(ui, /deadlineSource: facilitatorDeadline\.source/)
  assert.match(ui, /deadlineSource: arcadeDeadline\.source/)
  assert.match(ui, /data-deadline-source=\{config\.deadlineSource\}/)
  assert.match(ui, /text\("notAnnounced"\)/)
  assert.match(helper, /if \(program === "facilitator"\)/)
})

test("production refuses to publish a misleading fallback without Firebase settings", () => {
  const workflow = readRepoFile(".github/workflows/nextjs.yml")
  assert.match(workflow, /Verify Firebase Remote Config deployment settings/)
  for (const key of ["WXT_FIREBASE_API_KEY", "WXT_FIREBASE_PROJECT_ID", "WXT_FIREBASE_APP_ID"]) {
    assert.ok(workflow.includes(key), key)
  }
  const ui = readRepoFile("components/arcade/program-countdown.tsx")
  assert.match(ui, /!config\.apiKey \|\| !config\.projectId \|\| !config\.appId/)
  assert.match(ui, /Firebase browser config is incomplete/)
})

test("valid Firebase deadline keeps production priority over Hub metadata", () => {
  const fallback = initialDeadline("arcade", "", arcade)
  const hub = { deadline: "2027-06-20T23:59:59+05:30", source: "hub" }
  const remote = resolvedRemoteDeadline(fallback, arcade, "remote")
  assert.deepEqual(preferredArcadeDeadline(remote, hub), remote)
  assert.deepEqual(preferredArcadeDeadline(initialDeadline("arcade", arcade, arcade), hub), {
    deadline: arcade, source: "env",
  })
  assert.deepEqual(preferredArcadeDeadline(fallback, hub), hub)
  assert.deepEqual(preferredArcadeDeadline(fallback, null), fallback)
  assert.deepEqual(preferredArcadeDeadline(fallback, { deadline: null, source: "hub" }), {
    deadline: null, source: "hub",
  })
  assert.deepEqual(preferredArcadeDeadline(resolvedRemoteDeadline(fallback, "bad", "remote"), hub), hub)
  assert.equal(new Date(remote.deadline).toISOString(), "2026-12-25T18:29:59.000Z")
})
