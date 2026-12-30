"use client"

import { getWebsiteLocale, loadWebsiteCatalog, type WebsiteCatalog } from "@/lib/website-i18n"

import { createPortal } from "react-dom"
import { useEffect, useMemo, useState } from "react"
import {
  initialDeadline,
  arcadeTarget,
  ESTIMATED_ARCADE_START,
  type HubSchedule,
  resolvedRemoteDeadline,
  type DeadlineSource,
  type ResolvedDeadline,
  validatedDeadline,
} from "./countdown-deadline"
import { API_URL } from "./model"
import { hubSeasonDeadline, LEGACY_ARCADE_DEADLINE, scheduledStarts } from "./season-contract"

const HOST_SELECTOR = ".program-countdown-host"
const HERO_SELECTOR = ".arcade-hero"
const FACILITATOR_LAUNCHER_SELECTOR = ".facilitator-launcher"
const FIREBASE_CDN_VERSION = "12.18.0"
const DEFAULT_FETCH_INTERVAL_MS = 900_000
const DEFAULT_FETCH_TIMEOUT_MS = 60_000

type CountdownUnit = "day" | "hour" | "minute" | "second"
type CountdownSource = "fallback" | "remote" | "hub"

type ProgramCountdownConfig = {
  id: "facilitator" | "arcade"
  title: string
  deadline: string | null
  deadlineSource: DeadlineSource
  enabled: boolean
  remoteStart?: string | null
  upcoming?: boolean
  tone: "orange" | "blue"
}

type CountdownParts = {
  days: number
  hours: number
  minutes: number
  seconds: number
  ended: boolean
}

type FirebaseClientConfig = {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
}

type FirebaseAppModule = {
  initializeApp: (config: FirebaseClientConfig) => unknown
  getApps: () => unknown[]
  getApp: () => unknown
}

type RemoteConfigValue = {
  asString: () => string
  asBoolean: () => boolean
  getSource?: () => string
}

type RemoteConfigInstance = {
  defaultConfig: Record<string, string | number | boolean>
  settings: {
    minimumFetchIntervalMillis: number
    fetchTimeoutMillis: number
  }
}

type FirebaseRemoteConfigModule = {
  getRemoteConfig: (app: unknown) => RemoteConfigInstance
  fetchAndActivate: (remoteConfig: RemoteConfigInstance) => Promise<boolean>
  getValue: (remoteConfig: RemoteConfigInstance, key: string) => RemoteConfigValue
}

function readBoolean(value: string | undefined, fallback: boolean): boolean {
  if (!value?.trim()) return fallback

  const normalized = value.trim().toLowerCase()
  if (["0", "false", "off", "no"].includes(normalized)) return false
  if (["1", "true", "on", "yes"].includes(normalized)) return true
  return fallback
}

function readDuration(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

function defaultPrograms(): ProgramCountdownConfig[] {
  const arcadeSeasonDeadline = LEGACY_ARCADE_DEADLINE
  const facilitatorDeadline = initialDeadline(
    "facilitator",
    process.env.WXT_COUNTDOWN_DEADLINE_FACILITATOR,
    arcadeSeasonDeadline,
  )
  const arcadeDeadline = initialDeadline(
    "arcade",
    process.env.WXT_COUNTDOWN_DEADLINE_ARCADE,
    arcadeSeasonDeadline,
  )

  return [
    {
      id: "facilitator",
      title: "Facilitator Program",
      deadline: facilitatorDeadline.deadline,
      deadlineSource: facilitatorDeadline.source,
      enabled: readBoolean(process.env.WXT_COUNTDOWN_ENABLED_FACILITATOR, true),
      tone: "orange",
    },
    {
      id: "arcade",
      title: "Arcade",
      deadline: arcadeDeadline.deadline,
      deadlineSource: arcadeDeadline.source,
      enabled: readBoolean(process.env.WXT_COUNTDOWN_ENABLED_ARCADE, true),
      tone: "blue",
    },
  ]
}

function firebaseConfig(): FirebaseClientConfig {
  return {
    apiKey: process.env.WXT_FIREBASE_API_KEY?.trim() || "",
    authDomain: process.env.WXT_FIREBASE_AUTH_DOMAIN?.trim() || "",
    projectId: process.env.WXT_FIREBASE_PROJECT_ID?.trim() || "",
    storageBucket: process.env.WXT_FIREBASE_STORAGE_BUCKET?.trim() || "",
    messagingSenderId:
      process.env.WXT_FIREBASE_MESSAGING_SENDER_ID?.trim() || "",
    appId: process.env.WXT_FIREBASE_APP_ID?.trim() || "",
  }
}

function isLocalEnvironment(): boolean {
  const host = window.location.hostname
  const localHost = host === "localhost" || host === "127.0.0.1"
  const development = process.env.NODE_ENV === "development" || localHost
  const forceRemote = readBoolean(process.env.WXT_FORCE_REMOTE_CONFIG, false)
  return development && !forceRemote
}

async function importBrowserModule<T>(url: string): Promise<T> {
  return import(/* webpackIgnore: true */ url) as Promise<T>
}

function remoteDeadline(
  remoteModule: FirebaseRemoteConfigModule,
  remoteConfig: RemoteConfigInstance,
  key: string,
  fallback: ResolvedDeadline,
): ResolvedDeadline {
  const value = remoteModule.getValue(remoteConfig, key)
  return resolvedRemoteDeadline(fallback, value.asString(), value.getSource?.())
}

function remoteBoolean(
  remoteModule: FirebaseRemoteConfigModule,
  remoteConfig: RemoteConfigInstance,
  key: string,
  fallback: boolean,
): boolean {
  const value = remoteModule.getValue(remoteConfig, key)
  return value.getSource?.() === "remote" ? value.asBoolean() : fallback
}

let configRequest: ReturnType<typeof loadRemotePrograms> | undefined

function sharedPrograms() {
  return configRequest ??= loadRemotePrograms(defaultPrograms())
}

export async function webSeasonHistoryEnabled(): Promise<boolean> {
  return (await sharedPrograms()).historyEnabled
}

async function loadRemotePrograms(
  fallbackPrograms: ProgramCountdownConfig[],
): Promise<{ programs: ProgramCountdownConfig[]; source: CountdownSource; historyEnabled: boolean }> {
  if (isLocalEnvironment()) {
    return { programs: fallbackPrograms, source: "fallback", historyEnabled: true }
  }

  const config = firebaseConfig()
  if (!config.apiKey || !config.projectId || !config.appId) {
    // Never hide a missing deployment setting behind a plausible countdown.
    // Do not print Firebase credentials.
    console.warn("Program countdown: Firebase browser config is incomplete; remote deadlines cannot be loaded.")
    return { programs: fallbackPrograms, source: "fallback", historyEnabled: false }
  }

  try {
    const [appModule, remoteModule] = await Promise.all([
      importBrowserModule<FirebaseAppModule>(
        `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-app.js`,
      ),
      importBrowserModule<FirebaseRemoteConfigModule>(
        `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-remote-config.js`,
      ),
    ])

    const app =
      appModule.getApps().length > 0
        ? appModule.getApp()
        : appModule.initializeApp(config)
    const remoteConfig = remoteModule.getRemoteConfig(app)
    const facilitator = fallbackPrograms.find((item) => item.id === "facilitator")!
    const arcade = fallbackPrograms.find((item) => item.id === "arcade")!

    remoteConfig.defaultConfig = {
      arcade_season_history_enabled: true,
      arcade_season_web_enabled: true,
      countdown_deadline_facilitator: facilitator.deadline ?? "",
      countdown_enabled_facilitator: facilitator.enabled,
      countdown_start_arcade: "",
      countdown_deadline_arcade: arcade.deadline ?? "",
      countdown_enabled_arcade: arcade.enabled,
    }
    remoteConfig.settings = {
      minimumFetchIntervalMillis: readDuration(
        process.env.WXT_FIREBASE_FETCH_INTERVAL_MS,
        DEFAULT_FETCH_INTERVAL_MS,
      ),
      fetchTimeoutMillis: readDuration(
        process.env.WXT_FIREBASE_FETCH_TIMEOUT_MS,
        DEFAULT_FETCH_TIMEOUT_MS,
      ),
    }

    await remoteModule.fetchAndActivate(remoteConfig)

    // Resolve each program strictly from its own remote key. Firebase defaults
    // or absent remote values retain that program's own env/fallback status.
    const facilitatorDeadline = remoteDeadline(
      remoteModule,
      remoteConfig,
      "countdown_deadline_facilitator",
      { deadline: facilitator.deadline, source: facilitator.deadlineSource },
    )
    const arcadeDeadline = remoteDeadline(
      remoteModule,
      remoteConfig,
      "countdown_deadline_arcade",
      { deadline: arcade.deadline, source: arcade.deadlineSource },
    )

    return {
      historyEnabled:
        remoteBoolean(remoteModule, remoteConfig, "arcade_season_history_enabled", true) &&
        remoteBoolean(remoteModule, remoteConfig, "arcade_season_web_enabled", true),
      source:
        facilitatorDeadline.source === "remote" || arcadeDeadline.source === "remote"
          ? "remote"
          : "fallback",
      programs: [
        {
          ...facilitator,
          deadline: facilitatorDeadline.deadline,
          deadlineSource: facilitatorDeadline.source,
          enabled: remoteBoolean(
            remoteModule,
            remoteConfig,
            "countdown_enabled_facilitator",
            facilitator.enabled,
          ),
        },
        {
          ...arcade,
          remoteStart: remoteDeadline(remoteModule, remoteConfig, "countdown_start_arcade", {
            deadline: null, source: "unconfigured",
          }).deadline,
          deadline: arcadeDeadline.deadline,
          deadlineSource: arcadeDeadline.source,
          enabled: remoteBoolean(
            remoteModule,
            remoteConfig,
            "countdown_enabled_arcade",
            arcade.enabled,
          ),
        },
      ],
    }
  } catch (error) {
    console.warn("Program countdown Remote Config unavailable; using defaults.", error)
    return { programs: fallbackPrograms, source: "fallback", historyEnabled: false }
  }
}

/** A successful Hub response is authoritative even when no season is active. */
async function loadHubArcadeDeadline(): Promise<HubSchedule | null> {
  try {
    const url = new URL("/api/arcade/seasons", new URL(API_URL, window.location.origin))
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5_000) })
    if (!response.ok) return null
    const registry: unknown = await response.json()
    if (!registry || typeof registry !== "object" ||
      !("seasons" in registry) || !Array.isArray(registry.seasons)) return null
    return { deadline: validatedDeadline(hubSeasonDeadline(registry)), source: "hub", starts: scheduledStarts(registry.seasons) }
  } catch {
    return null
  }
}

function countdownParts(deadline: string, nowMs: number): CountdownParts {
  const deadlineMs = new Date(deadline).getTime()
  if (!Number.isFinite(deadlineMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true }
  }

  const diff = Math.ceil((deadlineMs - nowMs) / 1000) * 1000
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true }
  }

  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1_000),
    ended: false,
  }
}

function currentLocale(): string | undefined {
  if (typeof document === "undefined") return undefined
  return document.documentElement.lang || navigator.language || undefined
}

function unitLabel(unit: CountdownUnit, locale?: string): string {
  try {
    const unitPart = new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      unitDisplay: "long",
    })
      .formatToParts(2)
      .find((part) => part.type === "unit")?.value

    if (unitPart) return unitPart
  } catch {
    // Use the English fallback below when Intl unit formatting is unavailable.
  }

  return `${unit}s`
}

function deadlineLabel(deadline: string, locale?: string): string {
  const parsed = new Date(deadline)
  if (Number.isNaN(parsed.getTime())) return "—"

  try {
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: deadline.endsWith("Z") ? "UTC" : deadline.slice(-6),
      timeZoneName: "shortOffset",
    }).format(parsed)
  } catch {
    return parsed.toISOString()
  }
}

function formatPart(value: number): string {
  return String(value).padStart(2, "0")
}

function openFacilitatorDetails() {
  document
    .querySelector<HTMLButtonElement>(FACILITATOR_LAUNCHER_SELECTOR)
    ?.click()
}

function ProgramCard({
  config,
  locale,
  nowMs,
  catalog,
}: {
  catalog: WebsiteCatalog | null
  config: ProgramCountdownConfig
  locale?: string
  nowMs: number
}) {
  const text = (key: string) => catalog?.additional[`__countdown:${key}`] ?? ""
  const waiting = config.id === "arcade" && !config.deadline
  const title = config.id === "facilitator"
    ? catalog?.messages.facilitatorProgram ?? ""
    : config.upcoming || waiting ? text("next") : config.title
  const remaining = config.deadline ? countdownParts(config.deadline, nowMs) : null
  const timeParts: Array<{ unit: CountdownUnit; value: number }> = remaining
    ? [
        { unit: "day", value: remaining.days },
        { unit: "hour", value: remaining.hours },
        { unit: "minute", value: remaining.minutes },
        { unit: "second", value: remaining.seconds },
      ]
    : []

  return (
    <article
      className={`program-countdown-card tone-${config.tone}${!remaining ? " is-unconfigured" : remaining.ended ? " is-ended" : ""}`}
      data-program={config.id}
      data-program-state={config.upcoming ? "scheduled" : waiting ? "waiting" : !remaining ? "unconfigured" : remaining.ended ? "ended" : "active"}
      data-deadline-source={config.deadlineSource}
      aria-label={title}
    >
      <div className="program-countdown-heading">
        <span className="program-countdown-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {config.id === "arcade" ? (
              <>
                <path d="M8 5h8q4 0 5 6l1 6q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-6q1-6 5-6Z" />
                <path d="M6 10.5h4M8 8.5v4M15 11.5h.2M18 9h.2" />
              </>
            ) : (
              <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </>
            )}
          </svg>
        </span>
        <div>
          <strong>{title}</strong>
          {waiting ? <span role="status">{text("pending")}</span> : (
            <span>
              {config.deadlineSource === "estimate" && <b>{text("estimated")} · </b>}
              {!config.upcoming && <b>{text("deadline")} · </b>}
              {config.deadline ? <time dateTime={config.deadline}>{deadlineLabel(config.deadline, locale)}</time> : text("notAnnounced")}
            </span>
          )}
        </div>
      </div>

      {!remaining ? null : remaining.ended ? (
        <div className="program-countdown-ended" role="status">
          <div className="program-countdown-ended-copy">
            <strong>{catalog?.messages.unavailable}</strong>
            <span>{catalog?.messages.programTracker}</span>
          </div>
          {config.id === "facilitator" ? (
            <button
              className="program-countdown-ended-action"
              type="button"
              onClick={openFacilitatorDetails}
            >
              {catalog?.additional["View program details"]}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="program-countdown-clock">
          {config.upcoming && <b>{text("startsIn")}</b>}
          <div className="program-countdown-timer" role="timer" dir="ltr">
            {timeParts.map((part, index) => (
              <div className="program-countdown-part-wrap" key={part.unit}>
                {index > 0 ? <span className="program-countdown-separator" aria-hidden="true">:</span> : null}
                <div className="program-countdown-part">
                  <strong>{formatPart(part.value)}</strong>
                  <span>{unitLabel(part.unit, locale)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  )
}

export default function ProgramCountdown() {
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [locale, setLocale] = useState<string | undefined>(undefined)
  const [catalog, setCatalog] = useState<WebsiteCatalog | null>(null)
  useEffect(() => {
    let active = true
    void loadWebsiteCatalog(getWebsiteLocale(locale)).then(value => { if (active) setCatalog(value) }).catch(() => {})
    return () => { active = false }
  }, [locale])
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [programs, setPrograms] = useState<ProgramCountdownConfig[]>([])
  const [source, setSource] = useState<CountdownSource>("fallback")
  const [hubDeadline, setHubDeadline] = useState<HubSchedule | null>(null)

  useEffect(() => {
    const hero = document.querySelector<HTMLElement>(HERO_SELECTOR)
    if (!hero?.parentElement) return

    let countdownHost = document.querySelector<HTMLElement>(HOST_SELECTOR)
    let created = false

    if (!countdownHost) {
      countdownHost = document.createElement("div")
      countdownHost.className = HOST_SELECTOR.slice(1)
      hero.insertAdjacentElement("afterend", countdownHost)
      created = true
    }

    setHost(countdownHost)

    return () => {
      if (created) countdownHost?.remove()
    }
  }, [])

  useEffect(() => {
    const syncLocale = () => setLocale(currentLocale())
    syncLocale()

    const observer = new MutationObserver(syncLocale)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang", "data-locale"],
    })

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true
    const fallbackPrograms = defaultPrograms()
    setPrograms(fallbackPrograms)
    setSource("fallback")

    void sharedPrograms().then((resolved) => {
      if (!active) return
      setPrograms(resolved.programs)
      setSource(resolved.source)
    })

    return () => { active = false }
  }, [])

  const estimateElapsed = nowMs >= Date.parse(ESTIMATED_ARCADE_START)
  const elapsedStart = hubDeadline?.starts.find(start => Date.parse(start) <= nowMs)
  const remoteStart = programs.find(program => program.id === "arcade")?.remoteStart
  const remoteStarted = Boolean(remoteStart && Date.parse(remoteStart) <= nowMs)

  useEffect(() => {
    let active = true
    let loading = false
    const refreshHubDeadline = () => {
      if (loading) return
      loading = true
      void loadHubArcadeDeadline().then((deadline) => {
        loading = false
        // Keep the last authoritative snapshot on transient errors.
        if (active && deadline !== null) setHubDeadline(deadline)
      })
    }
    refreshHubDeadline()
    const interval = window.setInterval(refreshHubDeadline, 300_000)
    window.addEventListener("focus", refreshHubDeadline)

    return () => {
      active = false
      window.removeEventListener("focus", refreshHubDeadline)
      window.clearInterval(interval)
    }
  }, [elapsedStart, remoteStarted, estimateElapsed])

  const enabledPrograms = useMemo(
    () => [...programs].reverse().filter((program) => program.enabled).map((program) => {
      if (program.id !== "arcade") return program
      const deadline = arcadeTarget(
        { deadline: program.deadline, source: program.deadlineSource },
        hubDeadline,
        program.remoteStart,
        nowMs,
      )
      return { ...program, upcoming: deadline.upcoming, deadline: deadline.deadline, deadlineSource: deadline.source }
    }),
    [programs, hubDeadline, nowMs],
  )

  const usesHubDeadline = enabledPrograms.some((program) => program.deadlineSource === "hub")
  if (!host || !catalog || enabledPrograms.length === 0) return null

  return createPortal(
    <section
      className={`program-countdown-grid${enabledPrograms.length === 1 ? " is-single" : ""}`}
      aria-label={catalog?.messages.programTracker}
      data-config-source={usesHubDeadline ? "hub" : source}
    >
      {enabledPrograms.map((program) => (
        <ProgramCard key={program.id} config={program} locale={locale} nowMs={nowMs} catalog={catalog} />
      ))}
    </section>,
    host,
  )
}
