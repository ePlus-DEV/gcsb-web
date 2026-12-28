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

The homepage Arcade countdown preserves production precedence: a valid Firebase Remote Config deadline wins, then an explicit environment deadline, then the Hub's public `/api/arcade/seasons` registry, then the explicit legacy 2026 fallback of December 25 (UTC+05:30). It never creates an unannounced half-year season. Administrators must keep the remote deadline aligned with the corresponding Hub season; a stale explicit remote deadline intentionally retains precedence until updated. Facilitator settings remain independent. The score response type supports additive season metadata, but the existing calculators and slot widgets still intentionally use the 2026 ruleset until season-specific selection, storage, tiers, widget/share URLs and localized UI have been implemented. Historical queries remain on 2026 in the meantime.
