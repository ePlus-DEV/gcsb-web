import assert from "node:assert/strict"
import test from "node:test"
import { evaluateTypeScript, readRepoFile } from "./helpers/typescript-source.mjs"

const { isCurrent2026TierFeed, loadCurrent2026SlotPayload } = evaluateTypeScript(
  readRepoFile("components/arcade/tier-feed.ts")
    .replace('import { ARCADE_MILESTONES_URL } from "./model"', 'const ARCADE_MILESTONES_URL = "https://example.test/arcade_milestones.json"'),
)
const snapshot = [{ points: 50, spotsLeft: 3153, slots: 6000 }]

test("closed, unknown, failed, and other-season statuses never expose a stale snapshot", async t => {
  for (const status of [
    { seasonId: "2026", status: "collection_closed", observedAt: "2026-12-28T02:30:45Z" },
    { seasonId: "2026", status: "unavailable" },
    { seasonId: "2027-s1", status: "updated" },
    {}, null,
  ]) {
    assert.equal(isCurrent2026TierFeed(status), false)
    const mock = t.mock.method(globalThis, "fetch", async () => Response.json(status))
    assert.equal(await loadCurrent2026SlotPayload(new AbortController().signal), null)
    assert.equal(mock.mock.callCount(), 1, "never request the retained milestone payload")
    mock.mock.restore()
  }
  const mock = t.mock.method(globalThis, "fetch", async () => new Response("", { status: 503 }))
  assert.equal(await loadCurrent2026SlotPayload(new AbortController().signal), null)
  assert.equal(mock.mock.callCount(), 1)
})

test("an updated 2026 report preserves the existing availability path", async t => {
  const mock = t.mock.method(globalThis, "fetch", async url =>
    Response.json(String(url).includes("tier_feed_status")
      ? { seasonId: "2026", status: "updated", observedAt: "2026-12-25T11:51:53Z" }
      : snapshot))
  assert.deepEqual(await loadCurrent2026SlotPayload(new AbortController().signal), snapshot)
  assert.equal(mock.mock.callCount(), 2)
})

test("calculator and 2026 swag use one report gate and preserve the historical lookup", () => {
  for (const file of ["app/redesign-calculator.tsx", "app/calculator-client.tsx", "components/arcade/live-tier-slots.tsx"]) {
    assert.match(readRepoFile(file), /loadCurrent2026SlotPayload\(controller.signal\)/)
  }
  const picker = readRepoFile("components/arcade/season-picker.tsx")
  assert.match(picker, /ended && current\?\.id === defaultId && !options\.some\(s => s.status === "active"\)/)
  assert.match(readRepoFile("app/redesign-calculator.tsx"), /waitingHint=\{scoreCatalog.messages.seasonWaitingHint\}/)
  assert.doesNotMatch(readRepoFile("components/arcade/arcade-embed-widget.tsx"), /waitingHint=/)
})

test("safe slot and waiting copy is catalog-owned and present in all locales", () => {
  const locales = ["en", "vi", "ja", "ko", "zh_CN", "fr", "de", "es", "pt_BR", "it", "ru", "ar", "hi"]
  const keys = ["swagTotalSlots","swagSlotUnavailable","swagOverviewDescription","swagTierDescription","swagCapacityNote","swagSourceNote","swagEligibleTiers","swagCombinedNote","seasonWaitingHint","swagHistoricalReference","swagHistoricalNote","swagLineupComplete","swagRevealedRewards","tierNote","allocationMessage","liveSlots"]
  const en = JSON.parse(readRepoFile("public/i18n/locales/en.json"))
  for (const locale of locales) {
    const catalog = JSON.parse(readRepoFile(`public/i18n/locales/${locale}.json`))
    for (const key of keys) {
      assert.ok(catalog.messages[key]?.trim(), `${locale}: ${key}`)
      if (locale !== "en") assert.notEqual(catalog.messages[key], en.messages[key], `${locale}: ${key}`)
    }
  }
  assert.doesNotMatch(en.messages.tierNote, /6 hours|every/i)
  assert.doesNotMatch(en.messages.allocationMessage, /updated automatically/i)
})
