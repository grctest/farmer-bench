# Stage 1 — Orientation

**Question:** does `buildObservation` surface lot grade, buyer bids and any
discount schedule before a sale?

## What the source shows

- `src/farmbench/engine/observe.ts#buildObservation` publishes the sales slices through
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, which
  includes `cropQualityOutlook` and saleable lots with their grade/quality
  factors.
- `src/farmbench/tools/registry/quotes.ts#quotesToolEntries` registers
  `get_quality_schedule`, a read-only grade haircut schedule, plus
  `get_spot_quote` and `get_lot_provenance`.
- `get_market_prices` gives the current close, and `get_elevator_matrix`
  (`tools/registry/logistics.ts#logisticsToolEntries`) ranks buyers.

## Verdict

**Works.** Grade, schedule and bids are all observable before committing a lot.
No gap.

## Evidence

Source-verified: `engine/observe-views.ts#buildSalesObservationSlices`,
`tools/registry/quotes.ts#quotesToolEntries`.
