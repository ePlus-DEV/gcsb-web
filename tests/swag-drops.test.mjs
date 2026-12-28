import { readFileSync } from "node:fs"
import { createHash } from "node:crypto"
import assert from "node:assert/strict"
import test from "node:test"
import {
  evaluateTypeScript,
  readRepoFile,
} from "./helpers/typescript-source.mjs"

const swagSource = readRepoFile("components/arcade/swag-drops.ts")
const {
  ARCADE_SWAG_DROPS,
  ARCADE_SWAG_SEASONS,
  ARCADE_SWAG_TIERS,
  getSwagDropsForSeason,
  getSwagDropsForTier,
} = evaluateTypeScript(swagSource, "swag-drops.ts")

test("2026 swag registry contains only currently confirmed drops", () => {
  assert.deepEqual(ARCADE_SWAG_SEASONS, [2026])
  assert.deepEqual(ARCADE_SWAG_TIERS, ["trooper", "ranger", "champion", "legend"])
  assert.equal(ARCADE_SWAG_DROPS.length, 13)
  assert.equal(new Set(ARCADE_SWAG_DROPS.map((drop) => drop.id)).size, 13)

  const latest = ARCADE_SWAG_DROPS.slice(0, 3)
  assert.deepEqual(latest.map(item => item.id), ["arcade-stickers-trooper-ranger","arcade-stickers-champion-legend","arcade-pen-set"])
  assert.deepEqual(latest.map(item => item.tiers), [["trooper","ranger"],["champion","legend"],["legend"]])
  for (const item of latest) {
    assert.equal(item.dropNumber, 11)
    assert.equal(item.revealedOnIso, "2026-12-21")
    assert.equal(item.sourceUrl, "https://discuss.google.dev/t/swag-drop-arcade-sticker-packs/425114")
  }

  const charger = ARCADE_SWAG_DROPS[3]
  assert.equal(charger.id, "arcade-smart-gan-charger")
  assert.equal(charger.dropNumber, 10)
  assert.deepEqual(charger.tiers, ["legend"])
  assert.equal(charger.sourceUrl, "https://discuss.google.dev/t/swag-drop-the-arcade-smart-gan-charger/421866")
  assert.equal(charger.features.length, 5)
  assert.equal(charger.revealedOn, "December 10, 2026")

  const polo = ARCADE_SWAG_DROPS[4]
  assert.equal(polo.id, "arcade-polo-t-shirt")
  assert.equal(polo.dropNumber, 9)
  assert.equal(polo.revealedOnIso, "2026-11-26")
  assert.deepEqual(polo.tiers, ["trooper", "ranger"])
  assert.equal(polo.sourceUrl, "https://discuss.google.dev/t/swag-drop-the-arcade-polo-t-shirt/417386")
  assert.equal(polo.imageUrl, "/images/swag/2026/arcade-polo-t-shirt.gif")
  assert.equal(polo.features.length, 2)

  const tumbler = ARCADE_SWAG_DROPS[5]
  assert.equal(tumbler.id, "arcade-vacuum-tumbler")
  assert.equal(tumbler.dropNumber, 8)
  assert.equal(tumbler.revealedOnIso, "2026-11-13")
  assert.deepEqual(tumbler.tiers, ["champion", "legend"])
  assert.match(tumbler.sourceUrl, /swag-drop-the-arcade-vacuum-tumbler\/413540$/)
  assert.equal(tumbler.imageUrl, "/images/swag/2026/arcade-vacuum-tumbler.gif")
  assert.equal(tumbler.features.length, 6)

  const techpack = ARCADE_SWAG_DROPS[6]
  assert.equal(techpack.id, "arcade-techpack")
  assert.equal(techpack.dropNumber, 7)
  assert.equal(techpack.revealedOnIso, "2026-11-08")
  assert.deepEqual(techpack.tiers, ["champion", "legend"])
  assert.match(techpack.sourceUrl, /swag-drop-the-arcade-techpack\/411969$/)
  assert.equal(techpack.imageUrl, "/images/swag/2026/arcade-techpack.gif")
  assert.equal(techpack.features.length, 7)

  const lumi = ARCADE_SWAG_DROPS[7]
  assert.equal(lumi.id, "arcade-lumisnap-magnetic-fill-light")
  assert.equal(lumi.dropNumber, 6)
  assert.equal(lumi.revealedOnIso, "2026-11-03")
  assert.deepEqual(lumi.tiers, ["champion", "legend"])
  assert.match(lumi.sourceUrl, /swag-drop-the-arcade-lumisnap-magnetic-fill-light\/410531$/)
  assert.equal(lumi.imageUrl, "/images/swag/2026/arcade-lumisnap-magnetic-fill-light.gif")
  assert.equal(lumi.features.length, 5)

  const mug = ARCADE_SWAG_DROPS[8]
  assert.equal(mug.id, "arcade-magic-mug")
  assert.equal(mug.dropNumber, 5)
  assert.equal(mug.revealedOnIso, "2026-10-23")
  assert.deepEqual(mug.tiers, ["trooper", "ranger"])
  assert.match(mug.sourceUrl, /swag-drop-the-arcade-magic-mug\/407455$/)

  const bottle = ARCADE_SWAG_DROPS[9]
  assert.equal(bottle.id, "arcade-travel-bottle")
  assert.equal(bottle.dropNumber, 4)
  assert.equal(bottle.revealedOnIso, "2026-10-16")
  assert.deepEqual(bottle.tiers, ["trooper", "ranger"])
  assert.match(bottle.sourceUrl, /swag-drop-the-arcade-travel-bottle\/405316$/)
  assert.equal(bottle.imageUrl, "/images/swag/2026/arcade-travel-bottle.gif")
  assert.equal(bottle.features.length, 5)

  const popup = ARCADE_SWAG_DROPS[10]
  assert.equal(popup.id, "arcade-popup-pro")
  assert.equal(popup.dropNumber, 3)
  assert.equal(popup.revealedOnIso, "2026-10-12")
  assert.deepEqual(popup.tiers, ["champion", "legend"])
  assert.match(popup.sourceUrl, /swag-drop-the-arcade-popup-pro\/403522$/)
  assert.equal(popup.imageUrl, "/images/swag/2026/arcade-popup-pro.gif")
  assert.equal(popup.features.length, 5)

  const backpack = ARCADE_SWAG_DROPS[11]
  assert.equal(backpack.id, "arcade-backpack")
  assert.equal(backpack.season, 2026)
  assert.equal(backpack.dropNumber, 2)
  assert.equal(backpack.revealedOnIso, "2026-09-24")
  assert.deepEqual(backpack.tiers, ["ranger"])
  assert.match(backpack.sourceUrl, /swag-drop-the-arcade-backpack\/399232$/)
  assert.equal(backpack.imageUrl, "/images/swag/2026/arcade-backpack.gif")
  assert.equal(backpack.features.length, 5)

  const jacket = ARCADE_SWAG_DROPS[12]
  assert.equal(jacket.id, "weather-shield-jacket")
  assert.equal(jacket.dropNumber, 1)
  assert.deepEqual(jacket.tiers, ["champion", "legend"])
  assert.equal(
    ARCADE_SWAG_DROPS.some((drop) => drop.revealedOnIso.startsWith("2025-")),
    false,
  )
})

test("every 2026 swag image is a byte-for-byte local copy of its official forum GIF", () => {
  const originals = JSON.parse(readRepoFile("scripts/swag-2026-originals.json"))
  assert.equal(originals.length, ARCADE_SWAG_DROPS.length)
  assert.equal(new Set(originals.map(item => item.id)).size, ARCADE_SWAG_DROPS.length)
  for (const drop of ARCADE_SWAG_DROPS) {
    const original = originals.find(item => item.id === drop.id)
    assert.ok(original, drop.id)
    assert.equal(drop.sourceUrl, original.sourceUrl)
    assert.equal(drop.imageUrl, "/images/swag/2026/" + drop.id + ".gif")
    const expected = original.imageUrl.match(/^https:\/\/d2yds90mtvelsl\.cloudfront\.net\/original\/4X\/(?:[0-9a-f]\/){3}([0-9a-f]{40})\.gif$/)?.[1]
    assert.ok(expected, drop.id + " must have a pinned original forum GIF")
    const bytes = readFileSync(new URL("../public" + drop.imageUrl, import.meta.url))
    assert.match(bytes.subarray(0, 6).toString("ascii"), /^GIF(?:87a|89a)$/, drop.id)
    assert.equal(createHash("sha1").update(bytes).digest("hex"), expected, drop.id)
  }

  const artwork = readRepoFile("components/arcade/swag-artwork.tsx")
  assert.match(artwork, /NEXT_PUBLIC_BASE_PATH/)
  assert.match(artwork, /basePath \+ src/)
})

test("swag registry groups confirmed rewards by season and tier", () => {
  assert.equal(getSwagDropsForSeason(2026).length, 13)
  assert.equal(getSwagDropsForSeason(2025).length, 0)
  assert.deepEqual(getSwagDropsForTier("trooper", 2026).map((item) => item.id), ["arcade-stickers-trooper-ranger", "arcade-polo-t-shirt", "arcade-magic-mug", "arcade-travel-bottle"])
  assert.deepEqual(getSwagDropsForTier("ranger", 2026).map((item) => item.id), ["arcade-stickers-trooper-ranger", "arcade-polo-t-shirt", "arcade-magic-mug", "arcade-travel-bottle", "arcade-backpack"])
  assert.deepEqual(getSwagDropsForTier("champion", 2026).map((item) => item.id), ["arcade-stickers-champion-legend", "arcade-vacuum-tumbler", "arcade-techpack", "arcade-lumisnap-magnetic-fill-light", "arcade-popup-pro", "weather-shield-jacket"])
  assert.deepEqual(getSwagDropsForTier("legend", 2026).map((item) => item.id), ["arcade-stickers-champion-legend", "arcade-pen-set", "arcade-smart-gan-charger", "arcade-vacuum-tumbler", "arcade-techpack", "arcade-lumisnap-magnetic-fill-light", "arcade-popup-pro", "weather-shield-jacket"])
})

test("homepage and sitemap expose the season-aware swag experience", () => {
  assert.match(readRepoFile("app/page.tsx"), /<SwagDropsPreview \/>/)
  assert.match(readRepoFile("app/[locale]/page.tsx"), /<SwagDropsPreview \/>/)

  const preview = readRepoFile("components/arcade/swag-drops-preview.tsx")
  assert.match(preview, /swagSeasonPath\(CURRENT_SWAG_SEASON\)/)

  const sitemap = readRepoFile("app/sitemap.ts")
  assert.match(sitemap, /ARCADE_SWAG_SEASONS/)
  assert.match(sitemap, /swagTierPath/)
  assert.match(sitemap, /swagProductPath/)
})

test("swag pages distinguish reported remaining slots from total capacity", () => {
  const liveSlots = readRepoFile("components/arcade/live-tier-slots.tsx")
  const seasonPage = readRepoFile("app/swag-drops/2026/page.tsx")
  const detailPage = readRepoFile("app/swag-drops/2026/[slug]/page.tsx")

  assert.match(liveSlots, /loadCurrent2026SlotPayload/)
  assert.match(liveSlots, /copy\.swagTotalSlots/)
  assert.match(liveSlots, /copy\.swagSlotUnavailable/)
  assert.match(liveSlots, /format\(state\.spotsLeft \?\? state\.slots\)/)
  assert.match(liveSlots, /candidate\.spotsLeft/)
  assert.match(liveSlots, /Prize slots left/)
  assert.match(liveSlots, /Prize slots remaining/)
  assert.match(liveSlots, /copy\.liveSlots/)
  assert.doesNotMatch(liveSlots, /Loading live data|temporarily unavailable/)
  assert.match(liveSlots, /% left/)

  assert.match(seasonPage, /LiveTierSlots/)
  assert.match(seasonPage, /const totalRewards = drops\.length \+ promised\.length/)
  assert.match(seasonPage, /\{drops\.length\}\/\{totalRewards\}/)
  assert.doesNotMatch(seasonPage, /Swag still unrevealed|historicalEstimate|projected|≈/i)
  assert.match(detailPage, /LiveTierSlots/)
  assert.match(detailPage, /english\.messages\.swagEligibleTiers/)
  assert.match(seasonPage, /english\.messages\.swagCapacityNote/)
  assert.doesNotMatch(seasonPage, /live prize.slot|continuously updated/)
  assert.doesNotMatch(detailPage, /live prize.slot|Live remaining slots/)
})

test("season hub exposes a balanced reward board without hiding tier rewards", () => {
  const archivePage = readRepoFile("app/swag-drops/page.tsx")
  const seasonPage = readRepoFile("app/swag-drops/2026/page.tsx")
  const detailPage = readRepoFile("app/swag-drops/2026/[slug]/page.tsx")
  const seasonMeta = readRepoFile("components/arcade/swag-seasons.ts")

  assert.match(archivePage, /Swag drops by season/)
  assert.match(archivePage, /HistoricalSwagImage/)
  assert.match(archivePage, /const previews = drops\.slice\(0, 4\)/)
  assert.equal((archivePage.match(/flex h-32 gap-px/g) ?? []).length, 2)
  assert.equal((archivePage.match(/flex h-full flex-col overflow-hidden/g) ?? []).length, 2)
  assert.equal((archivePage.match(/mt-auto flex flex-wrap gap-2 pt-6/g) ?? []).length, 2)
  assert.match(seasonPage, /Google Skills Arcade 2026 swag drops/)
  assert.match(seasonPage, /2026 rewards by tier/)
  assert.match(seasonPage, /Current reward lineup/)
  assert.match(seasonPage, /english\.messages\.swagHistoricalReference/)
  assert.match(seasonPage, /english\.messages\.swagRevealedRewards/)
  assert.match(seasonPage, /const totalRewards = drops\.length \+ promised\.length/)
  assert.match(seasonPage, /\{drops\.length\}\/\{totalRewards\}/)
  assert.doesNotMatch(seasonPage, /Swag still unrevealed|historicalEstimate|projected|≈/i)
  assert.match(seasonPage, /Officially promised/)
  assert.doesNotMatch(seasonPage, /title: "Ranger bonus reward"/)
  assert.match(seasonPage, /Legend-only reward/)
  assert.match(seasonPage, /No named 2026 item yet/)
  assert.match(seasonPage, /revealedRelationship/)
  assert.match(seasonPage, /swagProductPath\(season, drop\.id\)/)
  assert.match(seasonPage, /lg:grid-cols-\[180px_minmax\(0,1fr\)\]/)
  assert.match(
    seasonPage,
    /lg:grid-cols-\[minmax\(220px,1\.35fr\)_minmax\(115px,\.7fr\)_minmax\(150px,\.9fr\)_auto\]/,
  )
  assert.match(seasonPage, /min-w-\[240px\] flex-1/)
  assert.doesNotMatch(seasonPage, /lg:grid-cols-\[170px_minmax\(0,1fr\)_210px\]/)
  assert.doesNotMatch(seasonPage, /Unrevealed item \{index \+ 1\}/)
  assert.doesNotMatch(seasonPage, /auto-rows-fr/)

  assert.match(seasonPage, /english\.messages\.swagHistoricalNote/)
  assert.match(seasonPage, /Hall of Swag Winners/)
  assert.match(seasonPage, /COMMUNITY_SWAG_GALLERY/)
  assert.match(seasonPage, /Shared by/)
  assert.match(seasonPage, /SyncWithAni/)
  assert.match(seasonPage, /Premal_Bhagat/)
  assert.match(seasonPage, /SWAG_2025_FINAL_REFERENCE_URL/)

  assert.match(seasonMeta, /historical estimate ≈5 items/)
  assert.match(seasonMeta, /historical estimate ≈6 items/)
  assert.match(seasonMeta, /historical estimate ≈7 items/)
  assert.match(seasonMeta, /historicalEstimateLabel: "≈5 items"/)
  assert.match(seasonMeta, /historicalEstimateLabel: "≈6 items"/)
  assert.match(seasonMeta, /historicalEstimateLabel: "≈7 items"/)
  assert.match(seasonMeta, /historicalReferenceItems/)
  assert.match(seasonMeta, /The Arcade Trooper Backpack/)
  assert.match(seasonMeta, /The Arcade Refresh Water Bottle/)
  assert.match(seasonMeta, /The Arcade Legend Backpack/)
  assert.match(seasonMeta, /officialPendingRewards/)
  assert.match(seasonMeta, /2025 Season 2 Champion package contained 6 items/)
  assert.match(seasonMeta, /that-s-a-wrap-on-google-skills-arcade-2025/)

  assert.match(detailPage, /generateStaticParams/)
  assert.match(detailPage, /BreadcrumbList/)
  assert.match(detailPage, /english\.messages\.swagLineupComplete/)
  assert.match(detailPage, /What we know about the \$\{season\} package/)
  assert.match(detailPage, /Historical reference only/)
  assert.match(detailPage, /historicalReferenceItems\.map/)
  assert.match(detailPage, /const totalRewards = drops\.length \+ pending\.length/)
  assert.match(detailPage, /\{drops\.length\}\/\{totalRewards\}/)
  assert.doesNotMatch(detailPage, /historicalEstimate|projected|still unrevealed|≈/i)
  assert.match(detailPage, /Officially promised/)
  assert.match(detailPage, /Waterfall allocation/)
  assert.match(detailPage, /Official Google reveal/)
  assert.match(detailPage, /Combined prize-slot capacity/)
})


test("2026 December 21 rewards update every tier", () => {
  const preview = readRepoFile("components/arcade/swag-drops-preview.tsx")
  const seasonPage = readRepoFile("app/swag-drops/2026/page.tsx")
  const detailPage = readRepoFile("app/swag-drops/2026/[slug]/page.tsx")
  const seasonMeta = readRepoFile("components/arcade/swag-seasons.ts")
  assert.equal(getSwagDropsForSeason(2026)[0]?.id, "arcade-stickers-trooper-ranger")
  assert.equal(getSwagDropsForTier("trooper", 2026).length, 4)
  assert.equal(getSwagDropsForTier("ranger", 2026).length, 5)
  assert.equal(getSwagDropsForTier("champion", 2026).length, 6)
  assert.equal(getSwagDropsForTier("legend", 2026).length, 8)
  assert.match(preview, /latest\.tiers/)
  assert.doesNotMatch(preview, /Arcade Champion · Arcade Legend/)
  assert.match(seasonPage, /updated=\{latest\?\.revealedOn/)
  assert.match(detailPage, /getSwagDropsForSeason\(season\)\.map/)
  assert.match(seasonMeta, /Trooper \+ Arcade Backpack/)
  assert.match(seasonMeta, /officialPendingRewards: \[\]/)
  assert.match(seasonMeta, /Arcade Vacuum Tumbler \+ Arcade Sticker Packs/)
  assert.match(seasonMeta, /knownMinimumItems: "5\+"/)
  assert.match(seasonMeta, /Champion \+ Arcade Smart GaN Charger \+ Arcade Pen Set/)
  assert.doesNotMatch(seasonMeta, /officialPendingRewards: \["Legend-only reward"\]/)
})
