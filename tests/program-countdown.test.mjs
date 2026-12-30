import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

const countdown = readFileSync(
  new URL("../components/arcade/program-countdown.tsx", import.meta.url),
  "utf8",
)
const styles = readFileSync(
  new URL("../app/styles/program-countdown.css", import.meta.url),
  "utf8",
)
const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8")
const nextConfig = readFileSync(new URL("../next.config.mjs", import.meta.url), "utf8")
const calculator = readFileSync(new URL("../app/redesign-calculator.tsx", import.meta.url), "utf8")
const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8")
const localizedPage = readFileSync(
  new URL("../app/[locale]/page.tsx", import.meta.url),
  "utf8",
)

test("program countdown is mounted on default and localized homepages", () => {
  assert.match(page, /import ProgramCountdown/)
  assert.match(page, /<ProgramCountdown \/>/)
  assert.match(localizedPage, /import ProgramCountdown/)
  assert.match(localizedPage, /<ProgramCountdown \/>/)
})


test("program countdown keeps a deterministic home position for every locale", () => {
  assert.match(calculator, /className="program-countdown-host" data-home-order="program-countdown"/)
  assert.ok(
    calculator.indexOf('className="program-countdown-host"') <
      calculator.indexOf("{extensionStrip}"),
  )
})

test("program countdown uses independent WXT defaults and an Arcade-only seasonal fallback", () => {
  assert.match(countdown, /LEGACY_ARCADE_DEADLINE/)
  assert.doesNotMatch(countdown, /month <= 6/)
  assert.match(countdown, /loadHubArcadeDeadline/)
  assert.match(countdown, /arcadeTarget\(/)
  assert.match(countdown, /data-config-source=\{usesHubDeadline \? "hub" : source\}/)
  assert.match(countdown, /WXT_COUNTDOWN_DEADLINE_FACILITATOR/)
  assert.match(countdown, /WXT_COUNTDOWN_ENABLED_FACILITATOR/)
  assert.match(countdown, /WXT_COUNTDOWN_DEADLINE_ARCADE/)
  assert.match(countdown, /WXT_COUNTDOWN_ENABLED_ARCADE/)
  assert.match(countdown, /initialDeadline\(/)
  assert.match(countdown, /setInterval\(\(\) => setNowMs\(Date\.now\(\)\), 1_000\)/)
})

test("program countdown fetches Firebase Remote Config and accepts only remote values", () => {
  assert.match(countdown, /firebase-app\.js/)
  assert.match(countdown, /firebase-remote-config\.js/)
  assert.match(countdown, /fetchAndActivate\(remoteConfig\)/)
  assert.match(countdown, /getValue: \(remoteConfig: RemoteConfigInstance, key: string\)/)
  assert.match(countdown, /resolvedRemoteDeadline\(fallback, value\.asString\(\), value\.getSource\?\.\(\)\)/)
  assert.match(countdown, /"countdown_deadline_facilitator"/)
  assert.match(countdown, /"countdown_deadline_arcade"/)
  assert.match(countdown, /data-deadline-source=\{config\.deadlineSource\}/)
  assert.match(countdown, /minimumFetchIntervalMillis/)
  assert.match(countdown, /fetchTimeoutMillis/)
  assert.match(countdown, /WXT_FORCE_REMOTE_CONFIG/)
})

test("Next exposes the extension-compatible WXT Firebase settings to the browser build", () => {
  for (const key of [
    "WXT_FIREBASE_API_KEY",
    "WXT_FIREBASE_AUTH_DOMAIN",
    "WXT_FIREBASE_PROJECT_ID",
    "WXT_FIREBASE_STORAGE_BUCKET",
    "WXT_FIREBASE_MESSAGING_SENDER_ID",
    "WXT_FIREBASE_APP_ID",
    "WXT_FIREBASE_FETCH_INTERVAL_MS",
    "WXT_FIREBASE_FETCH_TIMEOUT_MS",
    "WXT_COUNTDOWN_DEADLINE_FACILITATOR",
    "WXT_COUNTDOWN_ENABLED_FACILITATOR",
    "WXT_COUNTDOWN_DEADLINE_ARCADE",
    "WXT_COUNTDOWN_ENABLED_ARCADE",
  ]) {
    assert.match(nextConfig, new RegExp(key))
  }
  assert.match(nextConfig, /env: publicRuntimeEnv/)
})

test("program countdown uses localized Intl unit labels and a responsive stylesheet", () => {
  assert.match(countdown, /new Intl\.NumberFormat\(locale/)
  assert.match(countdown, /formatToParts\(2\)/)
  assert.match(countdown, /new Intl\.DateTimeFormat\(locale/)
  assert.match(countdown, /hero\.insertAdjacentElement\("afterend", countdownHost\)/)
  assert.match(layout, /\.\/styles\/program-countdown\.css/)
  assert.match(styles, /\.program-countdown-grid/)
  assert.match(styles, /@media \(max-width:720px\)/)
  assert.match(styles, /var\(--ds-surface\)/)
})

test("ended programs switch from zero countdown boxes to an archive-style state", () => {
  assert.match(countdown, /data-program-state=\{config.upcoming \? "scheduled" : waiting \? "waiting" : !remaining \? "unconfigured" : remaining\.ended \? "ended" : "active"\}/)
  assert.match(countdown, /remaining\.ended \? \(/)
  assert.match(countdown, /program-countdown-ended/)
  assert.match(countdown, /catalog\?\.messages\.unavailable/)
  assert.match(countdown, /catalog\?\.messages\.programTracker/)
  assert.match(countdown, /View program details/)
  assert.match(countdown, /FACILITATOR_LAUNCHER_SELECTOR/)
  assert.match(styles, /\.program-countdown-card\.is-ended/)
  assert.match(styles, /\.program-countdown-ended-action/)
})

test("unconfigured Facilitator never shows a season-end timer and reports missing Firebase settings", () => {
  const deadline = readFileSync(
    new URL("../components/arcade/countdown-deadline.ts", import.meta.url),
    "utf8",
  )
  assert.match(countdown, /deadline: facilitatorDeadline\.deadline/)
  assert.match(countdown, /deadline: arcadeDeadline\.deadline/)
  assert.match(countdown, /countdown_deadline_facilitator: facilitator\.deadline \?\? ""/)
  assert.match(countdown, /text\("notAnnounced"\)/)
  assert.match(countdown, /Firebase browser config is incomplete/)
  assert.match(countdown, /data-program-state/)
  assert.match(styles, /is-unconfigured/)
  assert.match(deadline, /if \(program === "facilitator"\)/)
  assert.match(deadline, /source: "unconfigured"/)
  assert.match(deadline, /source: "season-fallback"/)
})

test("production Firebase failures hide history without disabling countdown fallbacks", () => {
  assert.equal(countdown.match(/source: "fallback", historyEnabled: false/g)?.length, 2)
  assert.doesNotMatch(countdown, /historyEnabled \?\? true/)
  assert.match(countdown, /"arcade_season_history_enabled", true/)
  assert.match(countdown, /"arcade_season_web_enabled", true/)
})

test("upcoming and pending states use the locale catalog and a separate remote start", () => {
  for (const key of ["next", "startsIn", "pending", "estimated"]) assert.ok(countdown.includes(`text("${key}")`))
  assert.doesNotMatch(countdown, /Next Arcade season|Starts in|Start date not announced|>Estimated</)
  assert.match(countdown, /"countdown_start_arcade"/)
  assert.match(countdown, /scheduledStarts\(registry.seasons\)/)
})
