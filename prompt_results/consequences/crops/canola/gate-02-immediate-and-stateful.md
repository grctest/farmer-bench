# Gate 2 — Immediate and stateful (canola)

Verdict: **Pass** (source-derived; not re-probed).

The first effect of each omission is a persisted mutation on stand, field, work order or lot state, not a transient readout.

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_bees`, `store_grain`, `manage_storage` (see Gate 1). |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState` (`src/farmbench/tools/registry.ts`). |
| Handler | `createPlantingWorkOrder`, `createHarvestWorkOrder`, `store_grain` (`storage.ts:2416`). |
| Engine mutation | Plant: `applyPlantCompletion` writes `field.cropStand` (`src/farmbench/engine/crop-completion.ts:784-1738`) with `targetPlantsPerAcre: 393_250` (`canolaTargetPlantsPerAcre`, :1045-1050) and a `yieldPotentialPerAcre` that already carries the 0.65 stand (`yieldPopulationFactor`, :1022-1026). Crust: `cropWeatherStress` updates `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended` through `withStandTelemetry` (`src/farmbench/engine/crop-zones.ts:1782-1813`, `:1848-1958`; written at `agronomy.ts:1960-1988`). Pollination: the daily record's `pollinationFactor` is folded into `biologicalYieldPerAcre` (`src/farmbench/engine/phenology.ts:792-824`). Harvest: mints the lot and clears the stand (`crop-completion-harvest.ts:1407-1574`, `:453`). Storage: writes `storageQuality`/`wetHoldingHours`/`wetHoldingLimitHours` on the lot (`storage.ts:2525-2760`). |
| Scheduler/Night caller | `scheduler/index.ts:2689`; `market-system.ts:433` Night. |
| Persisted state | stand fields above; lot fields above; `fieldHistory` row written at planting (`field-history.ts#withPlantingHistoryQuality`). |
| Observation/alert | Gate 6 alerts; `harvestExplainView` (`src/farmbench/engine/observe-views.ts`) reads the same helpers. |
| Recovery action | Gate 7. |
| Buyer/disposal gate | Gate 8. |
| Ledger/NAV settlement | Gate 9. |
| Exact source symbol | See rows. |
| Evidence class | source-verified. |

## First effects by trigger

| Trigger | First persisted mutation |
|---|---|
| Early frost | `failedStandRisk` stamped on the plant effect (`registry-work-order-planting.ts:1577-1589`); `planterPopulationFactor` multiplies by `1 - failedStandRisk` when the seeded draw failed (`crop-completion.ts:946-954`), or `stage:'failed'`/`deathCause:'frost'` from `evaluateCropKillGates` (`agronomy.ts:1922-1935`). |
| Crust | `stand.crustLossPct` and lowered `emergedPlantsPerAcre` (agronomy telemetry, `agronomy.ts:1961-1971`). |
| No hives | lower `pollinationFactor` in `qualityHistory`; lower `biologicalYieldPerAcre` (`phenology.ts:798-824`). |
| Drought/heat | `stand.waterStressKyStage`/`etDeficitFactor` and `floweringHotDays` (`agronomy.ts:1960-1988`); daily quality product drop. |
| Never harvest | mature stand stays on the field; `stand.shatterPct` written each Night (`phenology.ts:804-817`). |
| Damp bin | lot `wetHoldingHours`/`wetHoldingLimitHours`, `storageQuality`, moisture unchanged; Night updates `quantity`, `valueCents`, `grade` (`market-system.ts:665-751`). |
| Legume predecessor | no canola-specific mutation is added: `rotationQualityCreditEligibleSuccessor('canola')` is false (`crop-quality.ts:636-640`), and `legumeNCreditForCrop` has no canola key (`crop-zones.ts:174-179`, `:1532`). |

## Notes

- Crust and pollination effects are persisted in stand telemetry and `qualityHistory`, not recomputed at sale; harvest reads the persisted stand (`crop-completion-harvest.ts:589-654`).
- No dispatcher call was executed.
