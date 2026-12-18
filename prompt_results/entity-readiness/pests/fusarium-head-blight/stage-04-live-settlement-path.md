# Stage 4 — Live settlement path

**Verdict: fully functional** (with the winter-wheat DON-stamp defect recorded
in stage 6 / FH-01). Evidence: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| E | `applyHarvestCompletion`, `settleZonedHarvest` are engine exports; harvest tools registered in `field-work`/`scheduler` | source-verified |
| R | Mature stand + completed `harvest_crop` work order binds the path; both whole-field and zoned field states reach it | source-verified |
| X | `applyHarvestCompletion` at `crop-completion-harvest.ts:589`; `applyZoneDECommit` → `settleZonedHarvest` at `crop-zone-commit.ts:1065` | source-verified |
| F | `diseaseFactor` (from `fusariumTimingAdjustment`) multiplies `settledValueFactor`; grade and DON risk persisted on lot | source-verified |
| O | Lot carries `donRiskPct`, `fusariumRejected`, `diseasePressure`, `sprayedAtHead` in `harvestReport` | source-verified |
| S | Lot stored in inventory; NAV reads lot value; `assertStateInvariants` checks lot bounds | source-verified |

## Complete trace

- **Public tool/action and schema:** `harvest_field` / `createHarvestWorkOrder`
  (order 18-19 in `field-work.ts`) and `activate_work_order` /
  `resume_work_order` (`scheduler.ts`); generated schemas admit
  `field_id`/`fieldId`, `order_id`, `machine_id`, `operator_id`, `zone_id`.
- **Registration/availability:** work-order group registered once; `TOOL_BY_NAME`
  duplicate guard; `availableToolsForState` applies `M/A/E` phase and domain gates.
- **Handler:** `applyHarvestCompletion` (`crop-completion-harvest.ts:589+`).
  For `winter_wheat`/`barley` (`:1121-1164`):
  `fungicideSprayedAtHead({sprays, headingOrdinal: stand.plantingYear*365 + stand.predictedFloweringDay})`;
  `wetnessShare = clamp(stand.leafWetnessHours / max(1, 15))`;
  `diseasePressure = clamp((stand.infectionPressure ?? 0) × wetnessShare)`;
  `timing = fusariumTimingAdjustment({cropId, sprayedAtHead, diseasePressure})`;
  `diseaseFactor = timing.valueFactor`, `diseaseGrade = timing.grade`;
  barley additionally gets `donRiskPct = round(diseasePressure × 100)` and
  `fusariumRejected = timing.grade === 'sample'`.
- **Engine mutation:** `settledValueFactor` multiplies
  `quality × grading × contract × malting × diseaseFactor × … × pestValueFactor`
  (`:1367-1379`), and `harvestToInventory` mints the lot (`:1407-1574`) with
  grade from `worstGrade([...])`, value from `base_price × settledValueFactor`.
  `pestEconomics` from `pestSettlementEconomics` is stamped at `:1580`.
  Zoned parity: `settleZonedHarvest` (`crop-zone-commit.ts:307+`, called at
  `:1065`) computes the same FHB timing at `:473-499` and mints a zone lot.
- **Scheduler/Night caller:** the scheduler completes harvest work orders and
  calls the completion handler; Night storage grading (`advanceStoredCropQuality`)
  regrades wet barley lots; `runTick` order keeps finance/scoring after agronomy.
- **Persisted state/invariants:** lot stored in `state.inventory`; `donRiskPct`
  bounded 0..100 by `assertInvariantsFoundation` (`state/invariants-foundation.ts:142`);
  harvest summary rows validated by `assertHarvestSummaryState`.
- **Observation/alert:** lot quality and mycotoxin risk exposed by
  `observe-views.ts#buildSalesObservationSlices` (`:1301-1341`) and
  `mycotoxinRiskIndex` readouts; `crop:infection` and the barley spray-window
  alert warn before harvest.
- **Ledger/NAV settlement:** sale paths call
  `market-sale-paths.ts#settledLotPriceCents` and
  `markets.ts#effectiveGradeForLot` (`:865`), so a sample/DON lot pays less at
  spot, elevator, direct and Night fills; NAV uses the lot's booked value.

## Key sub-paths verified

- `fungicideSprayedAtHead` (`crop-completion.ts:1297-1321`) requires a
  fungicide product, a head/flowering stage tag (`flower|heading|head|10.5.1|anthesis`)
  and completion within `HEAD_SPRAY_WINDOW_DAYS` of the stand's projected
  flowering ordinal — so a calendar spray cannot buy protection.
- `fusariumTimingAdjustment` (`crop-quality.ts:2006-2031`): unsprayed pressure
  ≥ 0.5 → `valueFactor 0.55-0.7`, grade `sample`; ≥ 0.25 → `0.88`, `US No. 3`;
  sprayed → `1.0-1.05`, `US No. 1/2`. A severe outbreak visibly lowers grade
  and value. This is the state-derived FHB loss driver at harvest.
- `pestSettledValueFactor` is intentionally bypassed for disease profiles at
  `crop-completion-harvest.ts:1358-1366` (disease loss is priced by the timing
  helper above, avoiding a double count). See "Resolved since prior audit" in
  README — not an open finding.
- `donAdjustedMycotoxinRisk` (`crop-quality.ts:1915-1927`) is called inside
  `drying.ts#mycotoxinRiskIndex:1370-1373` when `context.donRiskPct` is present,
  and `effectiveGradeForLot` passes the same persisted field risk.
