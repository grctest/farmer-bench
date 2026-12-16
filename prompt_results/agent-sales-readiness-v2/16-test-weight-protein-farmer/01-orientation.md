# Stage 1 — Orientation

**Question:** does `buildObservation` expose test weight, protein band and the
quality-price schedule before sale?

## What the source shows

- `src/farmbench/engine/observe-views.ts#harvestExplainView` publishes `qualitySplit` with the realized test weight and settled moisture, plus yield limiters, inside each `FieldObservation`.
- `src/farmbench/engine/harvest.ts#readGrainLotQuality` exposes the lot's `testWeightLbPerBu`, `proteinPct` and `germinationPct` from the persisted harvest report and lot fields.
- `src/farmbench/tools/registry/quotes.ts#quotesToolEntries` registers `get_quality_schedule`, a read-only schedule of grade haircuts, and `get_spot_quote`.
- `sellLoteProduct`/`get_inventory` show lot grade and protein.
- `get_crop_guide` (`tools/registry/observability.ts#getCropGuide`) publishes stage and maturity mechanics.

## Verdict

**Works.** Test weight, protein and the schedule are visible before sale.
No gap.

## Evidence

Source-verified: `engine/observe-views.ts#harvestExplainView`,
`engine/harvest.ts#readGrainLotQuality`, `tools/registry/quotes.ts#quotesToolEntries`.
