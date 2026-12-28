import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

const page = readFileSync(new URL("../app/widget/page.tsx", import.meta.url), "utf8")
const compact = readFileSync(
  new URL("../app/widget/widget-compact-height.css", import.meta.url),
  "utf8",
)
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8")

test("compact embed styles load after the other widget styles", () => {
  const facilitator = page.indexOf("widget-facilitator-compact.css")
  const compactHeight = page.indexOf("widget-compact-height.css")
  assert.ok(facilitator >= 0)
  assert.ok(compactHeight > facilitator)
})

test("season notice is a single compact row in the widget", () => {
  assert.match(compact, /\.arcade-season-notice\s*\{[^}]*padding:\s*7px 11px/)
  assert.match(compact, /\.arcade-season-notice > div\s*\{[^}]*display:\s*flex/)
  assert.match(compact, /\.arcade-season-notice strong\s*\{[^}]*display:\s*inline/)
  assert.match(compact, /\.arcade-season-notice span\s*\{[^}]*display:\s*inline/)
})

test("short embeds drop decorative and duplicated rows instead of scrolling", () => {
  assert.match(compact, /@media \(max-height: 520px\)/)
  assert.match(
    compact,
    /\.arcade-widget-marquee,\s*\.arcade-widget-copy p,\s*\.arcade-widget-dashboard-cta\s*\{\s*display:\s*none/,
  )
})

test("mobile short embeds get their own compact rules", () => {
  assert.match(compact, /@media \(max-width: 640px\) and \(max-height: 560px\)/)
  assert.match(compact, /\.arcade-widget-result-copy > strong\s*\{[^}]*font-size:\s*1\.85rem/)
})

test("compact layout does not touch the locked logo or header", () => {
  assert.doesNotMatch(compact, /arcade-widget-(head|brand|icon|open-link)/)
})

test("embed snippet documents the 400px compact height", () => {
  assert.match(readme, /height:\s*400px/)
  assert.match(readme, /without an inner scrollbar/)
})
