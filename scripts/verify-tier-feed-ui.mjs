import assert from "node:assert/strict"
import fs from "node:fs/promises"
import { chromium } from "playwright"
import { startStaticServer } from "./serve-static.mjs"

const server = await startStaticServer()
const screenshots = process.env.TIER_FEED_SCREENSHOTS
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {}),
})
const stale = [
  { points: 50, slots: 6000, spotsLeft: 3153 },
  { points: 75, slots: 4000, spotsLeft: 1804 },
  { points: 95, slots: 3000, spotsLeft: 529 },
  { points: 120, slots: 2500, spotsLeft: 156 },
]

try {
  if (screenshots) await fs.mkdir(screenshots, { recursive: true })
  for (const locale of ["en", "vi"]) {
    const { messages } = JSON.parse(await fs.readFile(new URL(`../public/i18n/locales/${locale}.json`, import.meta.url), "utf8"))
    // Both themes and screen sizes, using representative EN and VI layouts.
    for (const [theme, width] of [["light", 1280], ["dark", 390], ["dark", 1280], ["light", 390]]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, locale })
      await context.addInitScript(({ theme, locale }) => {
        localStorage.setItem("arcade-theme", theme)
        localStorage.setItem("arcade-points-locale", locale)
      }, { theme, locale })
      const page = await context.newPage()
      let staleRequests = 0
      let statusRequests = 0
      const json = data => ({ json: data, headers: { "access-control-allow-origin": "*" } })
      await page.route("https://**/*", route => {
        const url = route.request().url()
        if (url.includes("arcade_tier_feed_status.json")) {
          statusRequests++
          return route.fulfill(json({ seasonId: "2026", status: "collection_closed", observedAt: "2026-12-28T02:30:45Z" }))
        }
        if (url.includes("arcade_milestones.json")) {
          staleRequests++
          return route.fulfill(json(stale))
        }
        if (url.includes("/api/arcade/seasons")) return route.fulfill(json({
          defaultSeasonId: "2026",
          activeSeasonId: null,
          seasons: [{ id: "2026", name: "Google Skills Arcade 2026", status: "ended", queryEnabled: true, visible: true }],
        }))
        return route.abort()
      })
      const home = locale === "en" ? "" : "vi/"
      for (const path of [home, "swag-drops/2026/", "swag-drops/2026/trooper/", "swag-drops/2026/legend/"]) {
        const before = statusRequests
        const statusRequested = page.waitForRequest(url => url.url().includes("arcade_tier_feed_status.json"))
        await page.goto(server.url + path)
        await statusRequested
        await page.waitForFunction(expected => document.documentElement.classList.contains(expected), theme)
        await page.getByText(messages.swagTotalSlots, { exact: true }).first().waitFor({ state: "visible" })
        // Wait for the status request itself: SSR alone does not verify hydration.
        assert.ok(statusRequests > before, `${path}/${locale}: status feed not requested after hydration`)
        await page.waitForLoadState("networkidle")
        assert.equal(staleRequests, 0, "closed feed must never read the retained payload")
        assert.equal(await page.locator("body").innerText().then(t => t.includes("3,153")), false)
        if (path === home) {
          await page.getByText(messages.seasonWaitingHint, { exact: true }).waitFor({ state: "visible" })
          assert.ok(await page.locator(".tier-list").innerText().then(t => t.includes("6,000")))
        } else if (path.endsWith("trooper/") || path.endsWith("legend/")) {
          await page.getByText(messages.swagSlotUnavailable, { exact: true }).waitFor({ state: "visible" })
          await page.getByText(messages.swagLineupComplete, { exact: true }).first().waitFor({ state: "visible" })
        }
        if (path === "swag-drops/2026/") {
          assert.deepEqual(await page.locator("[data-reward-count]").allTextContents(), ["4/4", "5/5", "6/6", "8/8"])
        } else if (path.endsWith("trooper/") || path.endsWith("legend/")) {
          assert.equal(await page.locator("[data-reward-count]").textContent(), path.endsWith("legend/") ? "8/8" : "4/4")
        }
        if (path !== home) {
          await page.getByText(messages.swagHistoricalReference, { exact: true }).first().waitFor({ state: "visible" })
          assert.doesNotMatch(await page.locator("body").innerText(), /still unrevealed|projected rewards/i)
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${path}: horizontal overflow`)
        if (screenshots) {
          const label = path === home ? "calculator" : path.endsWith("trooper/") ? "trooper" : path.endsWith("legend/") ? "legend" : "swag"
          const section = path === home ? page.locator(".tier-list-panel").first() : page.getByText(messages.swagTotalSlots, { exact: true }).first()
          await section.scrollIntoViewIfNeeded()
          await page.screenshot({ path: `${screenshots}/${label}-${locale}-${theme}-${width}.png` })
        }
      }
      await context.close()
    }
  }
  console.log("Verified closed-feed hydration, capacity copy, 13-catalog-backed EN/VI UI, and light/dark mobile/desktop layouts.")
} finally {
  await browser.close()
  await server.close()
}
