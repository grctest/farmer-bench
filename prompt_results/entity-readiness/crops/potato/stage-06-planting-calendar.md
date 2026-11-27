# Stage 6 — Planting calendar: right, too early, too late

The Mar–May window, day-140 deadline, 0.7 void factor and 7 °C soil gate are live in settlement; the calibrated tiers and a potato replant trigger are absent, so frost/crust replant loops lack a potato path.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Mar 25–May 5 window / Apr 5–25 optimum published | committed-artifact | PASS | `potato.json:11-31`; `catalog/crops.ts#cropCalendarWindow:178` |
| `plantingDateYieldFactor` uses potato slope (optimum DOY 105, early 0.003, late 0.008) | source-verified | PASS | `timing-curves.ts#PLANTING_SLOPES:83-90`; caller `crop-completion.ts:490-503` |
| `soilTemperatureGate`/germination at 7 °C gate | source-verified | PARTIAL | `timing-curves.ts#soilTemperatureGate:179`, `PLANTING_SLOPES.potato.minSoilTempC=7:89`; `crop-completion.ts:523-530`; `crop-zones.ts:324-330`. Prompt's 7.2 °C is the GDD base, not this gate |
| `finalPlantingCoverage` + `FINAL_PLANTING_VOID_FACTOR=0.7` at day 140 | source-verified | PASS | `timing-curves.ts:744-795`; `crop-completion.ts:507-514`; warning `registry-work-order-planting.ts:149-161` |
| `calibratedPlantingYieldFactor`/`calibratedPlantingSoilTempGate` for potato | source-verified | FAIL | `timing-curves.ts#calibratedPlantingCropForCrop:305-312` returns null for potato (only corn/soybean/spring_grain) |
| `replantTriggered`/`replantEconomics` for potato | source-verified | PARTIAL | `REPLANT_TRIGGERS` only corn/soybean `timing-curves.ts:397-408`; `replantTriggered:425`; generic `replantEconomics` call at `registry-work-order-planting.ts:485` |
| Replant work order rebinds seed pieces + potato planter | source-verified | FAIL | No potato replant tool; `plant_field` fallback stand handling `registry-work-order-planting.ts:463-495` recomputes economics but does not bind a dedicated replant order |
| Prevented-planting insurance uses same calendar | source-verified | PASS (generic) | `information-programs.md` / `insurance-engine.ts#preventedPlantingCents`; RMA profiles `calibrated-finance.ts#RMA_CROP_PROFILES`; potato not in RMA set uses published day 140 |

## Full trace

- **Public tool/action + exact schema.** `plant_field` (`field_id`, `crop`, `seed_units`, optional `varietyId`, `seedLotId`, `contractId`, `finalPlantingOverride`, `machine_id`, `operator`; `field_work`, M/A); `claim_prevented_planting`. `registry.ts:262-266`, `registry/field-work.ts:90-119`.
- **Registration/availability predicate.** Unique; phase/field checks; `finalPlantingOverride` is caller-controlled but restores coverage by design (`timing-curves.ts:787`). No hidden state gate beyond field/crop validity.
- **Handler.** `createPlantingWorkOrder` (`registry-work-order-planting.ts:410-`) resolves crop from catalog, warns on final-planting/contract/rotation, computes replant economics for failed stands (`:463-495`), binds machine/operator or queues.
- **Engine mutation.** Completion multiplies `plantingDateYieldFactor` (or calibrated tier when available), herbicide-carryover, seed-lot/germination at slope gate (`:490-540`), and `finalPlantingCoverage === void_uninsured ? 0.7 : 1` (`:507-514`); stand created with predicted flowering day.
- **Scheduler/Night caller.** Scheduler executes plant orders; `agronomy.ts#createAgronomySystem` advances stand GDD nightly; crusting loss computed `crop-zones.ts:1287` and `replantRecommended` written to stand.
- **Persisted state + invariants.** `field.cropStand`, `stand.crustLossPct`, `stand.replantRecommended`, `stand.predictedFloweringDay`, `field.fieldHistory`; invariants validate stand quality ledger.
- **Observation/alert.** `get_field_status` publishes `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended`, `predictedFloweringDay` (`observability.ts:295-303`); `observe-alerts.ts` enables actionable notices; planting result carries warnings (`registry-work-order-planting.ts:134-161`).
- **Ledger/NAV settlement.** Seed expense/cash posted at completion (`registry-work-order-planting.ts:347-365`); growing crop valued by `crop-valuation.ts#growingCropValueCents`; void factor reduces realized lot value at harvest.
- **Exact source symbols.** `engine/timing-curves.ts#PLANTING_SLOPES#plantingDateYieldFactor#soilTemperatureGate#finalPlantingCoverage#FINAL_PLANTING_VOID_FACTOR#calibratedPlantingCropForCrop#REPLANT_TRIGGERS#replantTriggered#replantEconomics`, `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `engine/insurance-engine.ts#preventedPlantingCents`.
- **Evidence class.** Source-verified; catalog dates committed-artifact; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed PASS. Effective PARTIAL (legacy curves live, calibrated + replant absent). Observable PASS. Settled PASS. Repeatable PARTIAL. F-06 (Medium).

## Stage verdict

**Partially functional.** The deadline and void penalty are real; the calibration/replant layer advertised for this crop does not include potato.
