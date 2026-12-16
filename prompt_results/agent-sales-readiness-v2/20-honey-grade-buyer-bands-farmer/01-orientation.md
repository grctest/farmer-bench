# Stage 1 — Orientation

**Question:** does `buildObservation` show honey grade, buyer standing, capacity
bands and sale terms before a sale?

## What the source shows

- `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` derives
  siting, forage, bloom, mite and winter-risk evidence for observation and
  `get_apiary_quality` (`tools/livestock/apiary.ts#apiaryToolEntries`) without
  duplicating settlement logic.
- The honey sale returns the band, cap, premium and multiplier in its result
  (`sellLivestockProduct`), and `manage_bees action=standing` derives buyer
  standing through `derivedApiaryBuyerStanding`.
- `get_inventory` shows honey lots with grade, and `get_market_prices` the honey
  quote.
- `honeyTradeBlocked` (`tools/livestock/registry-apiary-harvest.ts`) is the shared
  hold every outlet checks.

## Verdict

**Works.** Grade, band, cap and terms are all visible before committing a lot.
No gap.

## Evidence

Source-verified: `engine/apiary-quality.ts#apiaryObservationProjection`,
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
