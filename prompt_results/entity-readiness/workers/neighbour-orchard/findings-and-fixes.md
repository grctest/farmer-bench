# Findings and fixes - `neighbour-orchard`, orchard ridge

## NOR-A1 - Sensitive-crop flag is spatial, but the price effect is generic (Low)

- Evidence: `sensitive_crop: true` feeds drift exposure (`src/farmbench/engine/community.ts:860-912`), while trade prices use the same `communityStandingMultiplier` as any neighbour (`:144-150`).
- Fix: Document that sensitivity affects complaint risk, not prices, or add a sensitivity term to the terms multiplier.
- Positive regression: A drift event beside the orchard docks more standing than beside a non-sensitive farm.
- Negative regression: A no-drift trade is priced identically to another farm at the same standing.
