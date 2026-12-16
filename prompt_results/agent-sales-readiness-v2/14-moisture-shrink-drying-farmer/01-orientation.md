# Stage 1 — Orientation

**Question:** does `buildObservation` surface moisture, shrink and drying terms
before the agent markets a lot?

## What the source shows

- `src/farmbench/engine/observe.ts#buildObservation` publishes saleable lots and
  storage/quality factors through `observe-views.ts#buildSalesObservationSlices`.
- `src/farmbench/engine/harvest.ts#moistureSettlementPreview` (invoked by
  `observe-views.ts` around line 1300) returns `moistureDiscountCents` and a
  projected moisture; the observation exposes `moistureDiscountCents` as a
  preview field (`observe.ts` around line 2213).
- `get_storage_status` (`tools/registry/observability.ts`) publishes lot
  moisture, temperature, aeration metadata and the wet-holding clocks.
- `tools/registry/logistics.ts#logisticsToolEntries` exposes the elevator
  matrix, including receiving terms (`dryingGatePct`, `severeGatePct`,
  `moistureDiscountCentsPerPoint`, `dryingFeeCentsPerBuPerPoint`,
  `elevator_shrink_pct_per_moisture_point` from grain handling).
- `get_inventory` shows per-lot `moisturePct`.

## Verdict

**Works.** Moisture and both fee bases are visible before selling. No gap.

## Evidence

Source-verified: `engine/observe-views.ts#buildSalesObservationSlices`,
`engine/harvest.ts#moistureSettlementPreview`,
`tools/registry/logistics.ts#logisticsToolEntries`.
