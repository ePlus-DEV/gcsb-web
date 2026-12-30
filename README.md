# gcsb-web

Google Cloud Skills Boost - Helper - Website

## Arcade widget embed

The widget is designed to work with an iframe-only embed. To let the widget receive the full embedding page URL through `document.referrer`, set an explicit iframe referrer policy:

```html
<iframe
  src="https://arcade.eplus.dev/widget"
  title="Arcade Points Widget"
  loading="lazy"
  referrerpolicy="no-referrer-when-downgrade"
  style="width: 100%; height: 400px; border: 0"
></iframe>
```

The compact embed layout fits both the score form and the result state in a
400px-tall iframe on desktop and mobile without an inner scrollbar. Taller
iframes keep the roomier layout.

For normal HTTPS pages embedding the HTTPS widget, this allows the parent page URL to be exposed to the iframe as the referrer. The widget removes the query string and hash before forwarding the source URL to outbound links.

The widget still supports `?source_url=` as the highest-priority explicit override.

Without a referrer policy that exposes the path, browsers may apply `strict-origin-when-cross-origin`, in which case a cross-origin iframe can only see the parent origin rather than the full page path.

## UI design system and color rules

**Canonical guide:** [docs/ui/DESIGN_SYSTEM.md](docs/ui/DESIGN_SYSTEM.md). New styles must use semantic tokens defined in `app/styles/design-tokens.css`, with violet for primary actions and theme-aware surfaces/text. The existing Arcade Points logo is locked by [AGENTS.md](AGENTS.md).

- `node scripts/design-color-guard.mjs --base origin/main` — reject newly added hardcoded colors or raw palette classes (fetch `origin/main` first).
- `yarn test:unit` — run the color guard regression tests with the existing unit tests.
- Visible UI PRs need light/dark screenshots and must pass the CI design-color gate; existing legacy colors are not automatically rewritten.

### Arcade season transition

The homepage counts down to the nearest visible scheduled season from Hub’s `/api/arcade/seasons` (midnight on `startsAt` in the season’s `timezone`). If Hub has no future schedule, administrators can set Firebase Remote Config string `countdown_start_arcade` to a confirmed ISO timestamp with an explicit offset or Z. Leave it empty until announced. This display setting never opens scoring. It takes effect on the next config fetch.

When there is no upcoming start, the card shows the current end time (future Firebase `countdown_deadline_arcade`, explicit environment deadline, then Hub). Between seasons, if neither source supplies a start, the homepage shows a one-time estimate for January 5, 2027 at 00:00 UTC+05:30. The localized estimate expires automatically and never enables scoring. The page refreshes Hub on focus, at launch and every five minutes. Facilitator settings remain independent. The score response type supports additive season metadata, but the existing calculators and slot widgets still intentionally use the 2026 ruleset until season-specific selection, storage, tiers, widget/share URLs and localized UI have been implemented. Historical queries remain on 2026 in the meantime.
