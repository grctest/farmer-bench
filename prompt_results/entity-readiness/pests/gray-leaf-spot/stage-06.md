# Stage 6 — Crop loss and quality

**Result: fully functional (with caveat).** Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | Corn/corn_early disease branch in `crop-completion-harvest.ts#applyHarvestCompletion:1189-1213`; `pestSettlementEconomics` at `:1392`; `yield.ts#diseaseSeverityYieldFactor`; sale path `market-sale-paths.ts#settledLotPriceCents`. | source-verified | yes |
| Reachable | A GLS outbreak with `stand.infectionPressure > 0` at harvest is reachable from seeded wet weather and a susceptible stage; no extra seam. | source-verified | yes |
| Executed | `diseasePressure = clamp(stand.infectionPressure)` (`:1197`); `profileForCropState` selects GLS (`:1198-1208`); `diseaseFactor = diseaseSeverityYieldFactor(diseasePressure, 0.18)` (`:1209-1212`); `diseaseGrade = 'US No. 2'` when factor < 0.92 (`:1213`); `pestEconomics` persisted on the lot (`:1580`). | source-verified | yes |
| Effective | `diseaseFactor` multiplies `settledValueFactor` (`:1372`), lowering lot value and grade; `valueCents` is the sale basis (docs: `enterprise-economics#Chains and sale paths`). | source-verified | yes |
| Observable/recoverable | `observe-views.ts:3230-3251` publishes a `disease-pressure` yield limiter with the settlement helper name; the lot carries `pestEconomics`. | source-verified | yes |
| Settled/durable | Lot value and grade persist into inventory; sale outlets read the graded `valueCents`, not caller labels. | source-verified | yes |
| Repeatable/economical | Loss factor bounded by 0.18; grade rule deterministic; replay-stable. | source-verified | yes |

## Complete trace

- **Public tool / action / schema:** harvest is a work-order flow
  (`createHarvestWorkOrder` → scheduler → `applyHarvestCompletion`); sale via
  `sell_spot` / `settle_elevator` / `sell_direct` consumes the graded lot. No
  caller key names a grade or loss factor.
- **Registration / availability predicate:** harvest work-order tools are in
  `fieldWorkToolEntries` / `registry-work-order-harvest.ts`; sale tools in
  `markets`/`logistics` groups; all pass the central uniqueness/visibility gate.
- **Handler / engine mutation:** `crop-completion-harvest.ts:1090-1224`
  derives `diseasePressure` per crop; for corn/corn_early it uses the persisted
  `stand.infectionPressure`, selects GLS through the single profile authority
  (honouring `settledPestProfileId`), and applies the published 18 % max loss.
  `pestSettlementEconomics` (`:1392-1398`) prices the preventable band and
  cost/efficacy from state; `pestSettledValueFactor` is applied only for
  non-disease guilds (`:1358-1366`) to avoid double-counting the disease loss
  already in `diseaseFactor`.
- **Scheduler / Night caller:** `applyHarvestCompletion` runs when a harvest
  order completes; Night storage regrade (`advanceStoredCropQuality`) may further
  adjust stored value, never below the persisted floor.
- **Persisted state / invariants:** lot `valueCents`, `grade`, `pestEconomics`;
  `HarvestSummaryRecord` (`harvest-summary.ts#upsertHarvestSummary`) records
  revenue/cost/net with idempotency key `fieldId:cropId:yearIndex`;
  `assertHarvestSummaryState` reconciles `netCents`.
- **Observation / alert:** `harvestExplainView` disease limiter calls the same
  `diseaseSeverityYieldFactor` the settlement uses, so the readout cannot drift
  (`observe-views.ts:3246-3250`).
- **Ledger / NAV settlement:** sale posts cash from `settledLotPriceCents`,
  which uses the graded quote and the lower of booked value and market quote;
  `scoreFarmRun` folds inventory value into NAV. A severe GLS outbreak lowers
  grade/bushels and thus cash and NAV through the normal lot path at every
  outlet.
- **Exact source symbols:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`,
  `src/farmbench/engine/pests.ts#pestSettlementEconomics`, `#pestSettledValueFactor`,
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- **Evidence class:** source-verified.

## Caveat (GLS-05, Low)

The corn/corn_early harvest haircut uses the **single persisted day's**
`stand.infectionPressure` (`crop-completion-harvest.ts:1197`), which
`withStandTelemetry` overwrites each tick (`agronomy.ts:2081`). Multi-day damage
is separately banked in `stand.cumulativeQuality`, so the lot is not unpriced,
but the extra `diseaseFactor` haircut reflects only the final day's pressure,
not a peak/accumulated outbreak. Exact fix and regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).
