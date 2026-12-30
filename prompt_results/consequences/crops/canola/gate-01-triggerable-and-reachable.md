# Gate 1 — Triggerable and reachable — canola

Run identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days (repeats seeds 2/3 at 730 days; `realism_v1` for crusting/storage seams). Evidence: **source-verified** on 2026-12-29; no runtime probe.

**Verdict: Pass (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (order 11, phase `'*'`, `schemaWithExtraArgs('plant_field','field_work',ZONE_SCOPE_PROPERTIES)` in `src/farmbench/tools/registry/field-work.ts`); `harvest_field` (order 17, phase `'*'`); `spray_field` (order 15, phase `'M/A/E'`); `manage_bees` (order 82, phase `'M/A/E'`, `src/farmbench/tools/livestock/apiary.ts`); `manage_storage` (order 25, phase `'M/A/E'`); `get_replant_advice` (order 1.95, phase `'*'`, `src/farmbench/tools/registry/observability.ts`); `get_field_status` (order 1.5, phase `'*'`); `get_storage_status` (`src/farmbench/tools/registry/observability.ts:247`). |
| Registration and availability predicate | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:882`) includes `fieldWorkToolEntries`, `apiaryToolEntries`, `storageToolEntries`, `observabilityToolEntries`; phase gating via `isToolAvailableInPhase`. All are registered and exported through `exportToolSchemas`. |
| Handler | `createPlantingWorkOrder` (`registry-work-order-planting.ts`) → `plantingFrostAssessment` → `frostPlantingGate`; `createHarvestWorkOrder`; `harvestGateOutcome` / `harvestWindowBlock`; `invokeApiaryTool`; storage tool handler. |
| Engine mutation | Planting: `applyPlantCompletion` (`crop-completion.ts`) writes `cropStand` with `populationFactor`, `seedQuality`, `yieldPotentialPerAcre`, `targetPlantsPerAcre=round(393250)`, `plantingFitness`, compaction and seedbed state; `plantingFrostStandFails` may thin by `failedStandRisk` (0.65 or 0.3). Harvest: `applyHarvestCompletion` → `harvestToInventory`, `withHarvestHistoryOncePerCropYear`. |
| Scheduler/Night caller | `runTick` (`tick.ts`) → agronomy update per field (`agronomy.ts`), including `cropWeatherStress` (crusting/replant), `advanceFieldCrop`, `refill`; `market-system.ts` Night shrink/heating; `scheduler/index.ts` completes work orders and calls `applyCropWorkOrderCompletion`. |
| Persisted state | `field.cropStand` (`plantingDay/Year`, `stage`, `gddAccrued`, `populationFactor`, `targetPlantsPerAcre`, `emergedPlantsPerAcre`, `crustLossPct`, `crustRain48hMm`, `replantRecommended`, `shatterPct`, `infectionPressure`), `field.fieldHistory`, `workOrders`, `inventory`, `ledger`. |
| Observation/alert | `get_field_status` (field decision projection), `field:replant`, `crop:crust`, `crop:canola_crust`, `crop:population_gap`, `crop:flowering_heat`, `crop:water_stress`, `crop:shatter`, `crop:frost`, `crop:infection`, `storage:aeration:<lot>`, `SILO_HEATING` notice. |
| Recovery action | `plant_field` replant (`effectData.replant:true`), `spray_field`, `manage_storage` (dry/aerate), `manage_bees` (place/contract hives), `terminate_crop` for failed stands. |
| Buyer/disposal gate | `sell_spot`, `settle_elevator`, `sell_direct`, `sell_specialty_ip` (canola_oil), disposal via `process_harvest_lot`/donation; the harvest lot value is set by `settledLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry` (`ledger.ts`) via seed expense, harvest sale, drying fee, storage shrink; `computeNav` / `scoreFarmRun` (`scoring.ts`); `assertStateInvariants` (`state/invariants.ts`). |
| Exact source symbols | `PLANTING_SLOPES.canola`, `plantingDateYieldFactor`, `calibratedPlantingCropForCrop`, `soilTemperatureGate`, `plantingFrostStandFails`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `REPLANT_TRIGGERS.canola`, `FINAL_PLANTING_DAYS.canola=140`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR=0.7`, `canolaShatterPct`, `standingShatterPct`, `shatterLossFactor`, `harvestShatterFactor`, `FLOWERING_HEAT_RULES.canola`, `WATER_STRESS_KY.canola`, `pollinationFactor`, `CROP_POLLINATION.canola`, `canonicalPollinationFactor`, `harvestPollinationValueFactor`. |
| Evidence class | source-verified; committed-artifact (`canola.json`, `grain-handling.json`, `seed-populations.ts`); no runtime probe. |

## Reachability assertions

- **Plant/frost/crust**: `plant_field` with `frostOverride` reaches `plantingFrostStandFails`; cold seedbed below `PLANTING_SLOPES.canola.minSoilTempC=5` is reachable (warning-only for zone plant via `validateZonePlant`, quality via `plantingSeedbedAssessment`); crusting requires `rainMmLast24h + dayRainMm > 25` on `loam`/`clay_loam` in `cropWeatherStress` (`crustingEmergenceLossFraction`), reachable before emergence.
- **No hives**: `manage_bees` `place`/`accept_contract` is the only hive source; the opening `apiary` is empty and `rentedHivesForField` is queryable. `pollinationFactor` is neutral until `stage === 'flowering'`; a no-hive canola flowering tick yields `1 - 0.15*0.5 = 0.925` lower bound, reachable and live.
- **Drought/heat**: `WATER_STRESS_KY.canola` (`flowering:1.2`) is reached through `waterStressKyDiagnostics`; `FLOWERING_HEAT_RULES.canola` (threshold 30 °C, stage `flowering`) is reached through the agronomy thermal-quality path and `floweringHeatYieldFactor`.
- **Pod shatter**: `standingShatterPct` writes `stand.shatterPct` every Night after maturity; `canolaShatterPct` reaches harvest `exposureQuantityFactor` and a US No. 2 grade ceiling at ≥20%.
- **Never harvest**: the stand remains `mature` past Aug 15 (no hard canola date gate in `harvestWindowBlock`; `outsideCatalogWindowWarning` is advisory); no inventory is minted until `harvest_field` completes.
- **Damp small-seed bin**: oilseed handling profile (`safe_storage_moisture_pct` 8–10, `elevator_severe_moisture_pct:13`, `test_weight_lb_per_bu:50`) reaches `grainNightShrinkLoss`, `siloHeatingRisk` (oilseed gate 15% / 15 C / 12 h) and `binMixingSpoilageShare`.

## Regression pair (gate-level)

- **Positive:** `plant_field` canola in the optimum window with in-band seed and hives, advance to flowering, harvest in window → stand matures, pollination factor ≤ 1.075, harvest lot at ≤ 39 bu/ac effective ceiling, legume +2% not applied.
- **Negative:** `plant_field` after the published final day (DOY 140 → run day 81) without `finalPlantingOverride` → `finalPlantingCoverage` = `void_uninsured`, `plantingFitness` ×0.7, no insurance coverage.
