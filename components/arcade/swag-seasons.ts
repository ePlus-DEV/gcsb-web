import type { ArcadeSwagTier } from "@/components/arcade/swag-drops"

export const CURRENT_SWAG_SEASON = 2026
export const SWAG_2025_FINAL_REFERENCE_URL =
  "https://discuss.google.dev/t/that-s-a-wrap-on-google-skills-arcade-2025/311521"

export const SWAG_TIER_META: Record<
  ArcadeSwagTier,
  {
    label: string
    title: string
    description: string
    pointsLabel: string
    slots: number
    rewardRule: string
    allocationNote: string
    packageRule: string
    knownMinimumItems: string
    knownMinimumNote: string
    waitingNote: string
    historicalEstimateItems: number
    historicalEstimateLabel: string
    historicalEstimateBasis: string
    historicalReferenceItems: readonly string[]
    officialPendingRewards: readonly string[]
  }
> = {
  trooper: {
    label: "Trooper",
    title: "Google Skills Arcade Trooper 2026 Rewards & Swag",
    description:
      "Arcade Trooper 2026 requirements, prize slots, reward rules, Waterfall behavior, historical package-size estimate, and confirmed Google Skills Arcade swag announcements.",
    pointsLabel: "50–74 points",
    slots: 6000,
    rewardRule:
      "Arcade Travel Bottle + Arcade Magic Mug + Arcade Polo T-Shirt + Arcade Sticker Packs",
    allocationNote:
      "Trooper is the broadest 2026 prize pool. Waterfall can move eligible participants into this pool when higher-tier capacity is exhausted.",
    packageRule: "Core Trooper swag pack · historical estimate ≈5 items",
    knownMinimumItems: "4+",
    knownMinimumNote:
      "Trooper · Confirmed 4",
    waitingNote: "Arcade Travel Bottle + Arcade Magic Mug + Arcade Polo T-Shirt + Arcade Sticker Packs",
    historicalEstimateItems: 5,
    historicalEstimateLabel: "≈5 items",
    historicalEstimateBasis:
      "2025 Season 2 Trooper finished with 5 items; used as the closest same-tier baseline for the 2026 foundational Trooper pack. This is a historical estimate, not a confirmed 2026 total.",
    historicalReferenceItems: [
      "The Arcade Trooper Backpack",
      "The Arcade Magnets",
      "The Arcade Sticker Sheet",
      "The Arcade Dry-Fit T-Shirt",
      "The Arcade Refresh Water Bottle",
    ],
    officialPendingRewards: [],
  },
  ranger: {
    label: "Ranger",
    title: "Google Skills Arcade Ranger 2026 Rewards & Swag",
    description:
      "Arcade Ranger 2026 requirements, prize slots, reward rules, Waterfall behavior, historical package-size estimate, and confirmed Google Skills Arcade swag announcements.",
    pointsLabel: "75–94 points",
    slots: 4000,
    rewardRule:
      "Trooper + Arcade Backpack",
    allocationNote:
      "Ranger has its own prize-slot pool. Waterfall allocation is separate from the reward bundle inheritance between Ranger and Trooper.",
    packageRule: "Trooper pack + 1 Ranger bonus · historical estimate ≈6 items",
    knownMinimumItems: "5+",
    knownMinimumNote:
      "Ranger · Confirmed 5",
    waitingNote: "Trooper + Arcade Backpack",
    historicalEstimateItems: 6,
    historicalEstimateLabel: "≈6 items",
    historicalEstimateBasis:
      "2026 officially defines Ranger as Trooper + 1. Using the 2025 Season 2 Trooper package of 5 items as the baseline gives an estimated 6-item Ranger package. This is not an official 2026 total.",
    historicalReferenceItems: [
      "The Google Cloud DIY Logo",
      "The Arcade Tumbler LED Lantern",
      "The Arcade Laptop Sleeve",
      "The Arcade USB Hub",
      "The Arcade Pen Duo",
    ],
    officialPendingRewards: [],
  },
  champion: {
    label: "Champion",
    title: "Google Skills Arcade Champion 2026 Rewards & Swag",
    description:
      "Arcade Champion 2026 requirements, 3,000 prize slots, historical package-size estimate, confirmed swag drops, and the Google Skills Arcade Waterfall and Snowball rules.",
    pointsLabel: "95–119 points",
    slots: 3000,
    rewardRule:
      "Weather-Shield Jacket + Arcade PopUp Pro + LumiSnap + Arcade TechPack + Arcade Vacuum Tumbler + Arcade Sticker Packs",
    allocationNote:
      "Champion has 3,000 prize slots. If a higher-tier pool fills, Waterfall determines how eligible participants roll into the next prize pool.",
    packageRule: "High-tier Champion collection · historical estimate ≈6 items",
    knownMinimumItems: "6+",
    knownMinimumNote:
      "Champion · Confirmed 6",
    waitingNote: "Weather-Shield Jacket + Arcade PopUp Pro + LumiSnap + Arcade TechPack + Arcade Vacuum Tumbler + Arcade Sticker Packs",
    historicalEstimateItems: 6,
    historicalEstimateLabel: "≈6 items",
    historicalEstimateBasis:
      "The official 2025 Season 2 Champion package contained 6 items, so 6 is used as a historical estimate until Google completes the 2026 lineup. This is not an official 2026 total.",
    historicalReferenceItems: [
      "The Google Cloud DIY Logo",
      "The Arcade Tumbler LED Lantern",
      "The Arcade Laptop Sleeve",
      "The Arcade USB Hub",
      "The Arcade Hoodie",
      "The Arcade Pen Duo",
    ],
    officialPendingRewards: [],
  },
  legend: {
    label: "Legend",
    title: "Google Skills Arcade Legend 2026 Rewards & Swag",
    description:
      "Arcade Legend 2026 requirements, 2,500 prize slots, historical package-size estimate, confirmed swag drops, and how Legend relates to Champion rewards.",
    pointsLabel: "120+ points",
    slots: 2500,
    rewardRule:
      "Champion + Arcade Smart GaN Charger + Arcade Pen Set",
    allocationNote:
      "Legend is the highest 2026 prize tier with 2,500 slots. Waterfall applies to prize-slot allocation, not to which swag belongs to a tier.",
    packageRule: "Champion + 2 · historical estimate ≈7 items",
    knownMinimumItems: "8+",
    knownMinimumNote:
      "Legend · Confirmed 8",
    waitingNote: "Champion + Arcade Smart GaN Charger + Arcade Pen Set",
    historicalEstimateItems: 7,
    historicalEstimateLabel: "≈7 items",
    historicalEstimateBasis:
      "Legend 2025 · 7 items",
    historicalReferenceItems: [
      "The Arcade Legend Backpack",
      "The Google Cloud DIY Logo",
      "The Arcade Tumbler LED Lantern",
      "The Arcade Laptop Sleeve",
      "The Arcade USB Hub",
      "The Arcade Hoodie",
      "The Arcade Pen Duo",
    ],
    officialPendingRewards: [],
  },
}

export function swagSeasonPath(season: number): string {
  return `/swag-drops/${season}/`
}

export function swagTierPath(season: number, tier: ArcadeSwagTier): string {
  return `/swag-drops/${season}/${tier}/`
}

export function swagProductPath(season: number, id: string): string {
  return `/swag-drops/${season}/${id}/`
}
