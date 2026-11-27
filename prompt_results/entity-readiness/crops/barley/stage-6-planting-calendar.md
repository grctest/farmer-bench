# Stage 6 — Planting calendar: right, too early, too late

**Verdict: Partially functional.** The Mar 20–Apr 25 window, 4 °C canonical gate, calibrated spring-grain late tiers and final-planting void factor are live. Barley has no population-based replant trigger (B-07) and the calibrated gate is 3 °C (B-10). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Full/optimal window | `barley.json:11-31`; `withinPlantingWindow` `crops.ts:191-201` | source-verified | Exposed/Effective |
| `PLANTING_SLOPES` barley optimum 105, early 0.002, late 0.005, 4 °C | `timing-curves.ts:77-82` | source-verified | Effective |
| `soilTemperatureGate` / `calibratedPlantingSoilTempGate` | `timing-curves.ts:179,335-347`; live `crop-zones.ts:328-330`; whole-field germination factor `crop-completion.ts:523-529` uses 4 °C | source-verified | Executed (3 °C divergence B-10) |
| `calibratedPlantingYieldFactor` spring_grain tiers | `timing-curves.ts:275-331`; live `crop-completion.ts:499` | source-verified | Executed |
| `FINAL_PLANTING_DAYS.barley = 125` | `timing-curves.ts:721-753`; derived from RMA profiles for insured crops | source-verified | Effective |
| `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR = 0.7` | `timing-curves.ts:781-795`; live `crop-completion.ts:508-513` | source-verified | Executed |
| Too-early cold soil → crusting/stand kill | `CRUSTING_EMERGENCE` `timing-curves.ts:353-390`; `crop-zones.ts:1285-1304` | source-verified | Effective |
| Too-late → lost GDD/heat at heading | `remainingSeasonGddForDay` (`varieties.ts`), `floweringHeatYieldFactor` `agronomy.ts:1126` | source-verified | Effective |
| Replant work order rebinds seed/labour/machine | `registry-work-order-planting.ts:485` uses `replantEconomics`; scheduler binding | source-verified | Partial (no barley trigger B-07) |
| Insurance prevented-planting paths use same calendar | `insurance-engine.ts` reads `finalPlantingDayForCrop` (`timing-curves.ts:756`) | source-verified | Effective |

## Full trace

- **Public tool/action + exact schema.** `plant_field` (`tools/registry/field-work.ts:90`) and work-order creation (`registry-work-order-planting.ts`) accept `cropId`, `fieldId`, `plantingDay`/day derived from clock, `seedLotId`, `varietyId`, `meterSetting`, `seedPlateId`; `get_crop_guide` publishes the window (B-12), `get_field_status` shows soil temperature and trafficability.
- **Registration/availability predicate.** `field_work` domain, phase windows; `maybeActivateCropWorkOrder` keeps `proposed` orders with `enableTool: activate_work_order` when resources cannot bind (`registry-work-orders.ts`); `work-order-planning.ts:161-174` derives slope/final-day previews.
- **Handler.** `applyPlantWorkOrderCompletion` (`crop-completion.ts:490-582`) computes `plantingFitness` from `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `lateInsuranceFactor` from `finalPlantingCoverage`/void factor, germination factor from soil temperature, seedbed/setup/mulch/plow factors, then `createCropStand` (`:640`).
- **Engine mutation.** `FieldState.cropStand` (crop, stage, GDD target, population factor, predicted flowering), field history after harvest; seed inventory consumed at activation, not for a `proposed` order.
- **Scheduler/Night caller.** `createSchedulerSystem` binds machine/operator; night agronomy advances GDD; `runTick` checks invariants.
- **Persisted state + invariants.** `cropStand.plantingDay`, `gddTarget`, `populationFactor`, `predictedFloweringDay`, `qualityHistory`; `assertStateInvariants` checks stand quality ledger/sensitivities; `invariants-foundation.ts` bounds `proteinInputs`.
- **Observation/alert.** `get_field_status` shows soil temperature, window-derived opportunities; `replantRecommended`/`crustLossPct` are published but false for barley (B-07); deadline notices for final-planting day.
- **Ledger/NAV settlement.** Seed cost posts at input order/activation; `growingCropValueCents` values the stand; harvest value carries planting fitness; NAV haircuts via `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts`).
- **Exact source symbols.** `timing-curves.ts#PLANTING_SLOPES:34`, `#soilTemperatureGate:179`, `#calibratedPlantingSoilTempGate:335`, `#FINAL_PLANTING_DAYS:744`, `#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795`; `crop-completion.ts:490-582,640`; `crops.ts#withinPlantingWindow:192`; `registry-work-order-planting.ts:485`.
- **Evidence class.** `source-verified`. `runtime-probed`: none.

## Gaps carried forward

B-07 (no barley replant trigger), B-10 (3 °C vs 4 °C calibrated gate), B-12 (guide does not publish the window). Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md).
