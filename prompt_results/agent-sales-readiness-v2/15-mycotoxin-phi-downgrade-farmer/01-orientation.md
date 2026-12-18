# Stage 1 — Orientation

**Question:** do `buildObservation` and the compliance tools expose spray
intervals, wet-held lots and residue status before an agent acts?

## What the docs say

- `lat.md/crops.md` (Hauling and storage) promises that `get_storage_status`
  publishes grain temperature behind each heating estimate, that wet-holding
  clocks are tracked, and that co-stored lots share bin air.
- `lat.md/compliance-trade.md` (Food safety) promises that `buildObservation`
  publishes `strict: true` on the spray-label readout, that residue tests,
  withdrawal periods and lot traceability gate animal and crop sales, and that
  absent evidence fails closed.
- `lat.md/tools.md` (Observations) promises a compact view with `readiness`,
  `pendingInputs`, alerts naming enabling tools, and every projected number
  carrying an `ObservationBasis`.

## What the code actually publishes

| Surface | Symbol | What an agent can read |
|---|---|---|
| Observation sales slice | `src/farmbench/engine/observe.ts#buildObservation` → `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | per saleable lot: stored `grade`, `gradeDiscountRate`, `buyerStandingMultiplier`, `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`, `spotQuoteSource`, `phiViolated`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours`, `wetHoldingLimitHours`, `traceable`, `provenanceLotId`, `enablingTool: 'sell_spot'` (`SaleableLotObservation`, observe.ts ~2193) |
| Observation storage slice | `src/farmbench/engine/observe-views-slices.ts#buildStorageObservationSlice` | structure `riskSummary {heating, sampleGradeSuspected, wetHolding}`, per-lot `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `siloHeatingRisk`, `sampleGradeSuspected`, `enablingTool` |
| Storage status tool | `src/farmbench/tools/registry/observability.ts#get_storage_status` | `mycotoxinSampleGradeThreshold`, `provisionalGrainTemperatureC` + labelled basis, per-lot risk readout from `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Food-safety status | `src/farmbench/tools/registry/w3-read-tools.ts#get_food_safety_status` | herd withdrawal countdowns, lot `holdActive`, `traceabilityLotId`, `saleBlock`, apiary withdrawal, tested products, fine amount |
| Provenance | `src/farmbench/tools/registry/quotes.ts#get_lot_provenance` | `traceable`, `provenanceLotId`, `binTemperatureC` from `src/farmbench/engine/food-safety.ts#lotBinTemperatureC` |
| Spray interval | `src/farmbench/tools/registry/w3-read-tools.ts#get_crop_protection_label` | per-product label: `phiDays`, `reiHours`, buffer, stage ladder, `enablingTool` |
| Field decision read | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` | `sprayResistance.lastSpray {orderId, productId, modeOfAction, yearIndex, day}`, same-mode resistance, pest pressure, wildlife, pollination |

## Verdict

**Works, with three gaps.**

1. Wet-held lots are fully readable: hours, limit, status and an enabling tool
   appear in both the observation and `get_storage_status`.
2. Residue status is only half readable. `get_food_safety_status` reports holds
   and sale blocks but never the persisted `residueTestResult` that the sale gate
   will replay, and `RESIDUE_REJECTED` carries no enabling tool. A failed lab
   screen is invisible until the sale is refused (stage 6, M-03/M-08).
3. Spray intervals are not exposed as a decision. The observation shows the last
   spray's product and day but no `phiUntilDay`; the only PHI number an agent can
   read is the label's `phiDays` from `get_crop_protection_label`, which it must
   join to the spray day itself. `get_spray_stop_status` covers work-window and
   wind/rain stop rules, not PHI.

The saleable-lot row also publishes **two different prices for the same lot**:
`netQuoteCentsPerUnit` is derived from the stored `grade`
(`observe-views.ts` ~1289-1296) while `spotQuoteCentsPerUnit` comes from
`src/farmbench/engine/markets.ts#spotQuoteForLot`, which uses
`src/farmbench/engine/drying.ts#effectiveGradeForLot`. When a wet lot's stored
grade is `US No. 1` but its effective grade is `sample`, the two quote fields are
derived from a 0% and a 15% haircut respectively; they only collapse to the same
number when the book-value cap binds (stage 3, M-02; stage 4, M-04).

## Fixes

- Publish one effective grade and one risk index per saleable lot, from
  `effectiveGradeForLot` + `coStoredMycotoxinRisk`, and delete the parallel
  `netQuoteCentsPerUnit` derivation (or label it `storedGradeQuote`).
- Add `phiUntilDay` (from `src/farmbench/engine/application-constraints.ts#phiUntilDay`)
  to `fieldDecisionProjection` and to `get_spray_stop_status`.
- Add the persisted `residueTestResult` and its remedy to
  `get_food_safety_status`, and an `enablingTool` to `RESIDUE_REJECTED`.

## Evidence

Source-verified: `engine/observe.ts#buildObservation`,
`engine/observe-views.ts#buildSalesObservationSlices`,
`engine/observe-views-slices.ts#buildStorageObservationSlice`,
`tools/registry/observability.ts#get_storage_status`,
`tools/registry/w3-read-tools.ts#get_food_safety_status`,
`tools/registry/quotes.ts#get_lot_provenance`,
`tools/registry/w3-read-tools.ts#get_crop_protection_label`,
`engine/observe-alerts.ts#fieldDecisionProjection`.
