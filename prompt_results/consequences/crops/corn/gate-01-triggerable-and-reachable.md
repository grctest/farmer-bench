# Gate 1 — Triggerable and reachable

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Partially functional.** Every public omission and exposure named by
the prompt is reachable through a registered tool and a live scheduler/Night
caller. Two gaps remain: the default zoned planting path does not apply the
calibrated late-planting curve/coverage void (F2), and unharvested corn never
gets a carryover marker (F1).

Run identity for every row below: seed `1`, ruleset `standard`, canonical
`standard` opening (`F-001`, 40 ac, two zones), observability `full`, livestock
detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, horizon 365 days (730 for rollover). Evidence class is
`source-verified` unless marked otherwise.

## Trace tuple

| Field | Public path, registration and live chain |
|---|---|
| Public tool/action and schema | `plant_field` (`fieldWorkToolEntries`, order 11, phase `*`); `harvest_field` (order 17, phase `*`); `spray_field` (order 15, `M/A/E`); `irrigate_field` (order 15.1, `M/A/E`); `terminate_crop` (order 15.2, `M/A/E`); `fertilise_field` (order 16, `M/A/E`); `scout_field` (order 17.5, phase `*`); `manage_storage` (order 25, `M/A/E`); `store_grain` (order 26, `M/A/E`); `sell_spot`; `haul_load`; `settle_elevator`; `sell_direct`; `donate`; `get_field_status`; `get_crop_guide`; `get_replant_advice`; `get_corn_mrtn_n_rate_band`. Schemas are built by `schemaWithExtraArgs` and validated by `validateToolArgs`. |
| Registration and availability predicate | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) is the immutable superset; `availableToolsForState` filters by phase and domain; `providerVisibleTools` hides placeholders; `toolsForPhase` uses `'*'`/`M/A/E` gating. `plant_field`/`harvest_field` are `'*'`; `spray_field`/`fertilise_field`/`store_grain`/`manage_storage` are morning/afternoon/evening; `manage_storage` also advertises read actions. |
| Handler | `fieldWorkToolEntries` (`src/farmbench/tools/registry/field-work.ts`) → `createPlantingWorkOrder`/`createZonedPlantingWorkOrder` (`registry-work-order-planting.ts`), `createHarvestWorkOrder`/`createZonedHarvestWorkOrder` (`registry-work-order-harvest.ts`), `createSprayWorkOrder`/`createFertilizerWorkOrder`/`createTerminateWorkOrder`; `storageToolEntries` (`registry/storage.ts#store_grain`/`manage_storage`); `harvestLogisticsToolEntries`; `sell_spot` in `markets-tool-sell-spot.ts`; `settle_elevator`/`haul_load` in `registry/logistics.ts`; `donate` in `registry/community.ts`. |
| Engine mutation | Planting: `applyPlantCompletion` (whole-field) and `plantZone`/`applyZoneDECommit` (zoned) create the stand, write `plantingFitness`, `yieldPotentialPerAcre`, `initialQuality`, `cropStand`; `plantingFrostStandFails`/`frostStandFailed` can fail the stand. Standing: `createAgronomySystem` → `advanceFieldCrop` → `advanceCropStandTick` writes GDD/stage/quality and `shatterPct`; `evaluateCropKillGates` writes `stage:'failed'` and death cause. Harvest: `harvestToInventory`/`applyHarvestCompletion` writes the lot, marks history, clears the stand. Night: `createMarketSystem` applies `grainNightShrinkLoss`, `siloHeatingRisk`, `grainGradeAfterAging`, `advanceWetHoldingClocks`; `pest`, `storage`, `soil` updates run in `agronomy`/`market-system`. |
| Scheduler / Night caller | `runSchedulerTick`/`scheduler/index.ts` completes active orders and posts seed expense on dispatch; `runTick` (`engine/tick.ts`) runs the canonical 16-system order; agronomy is called each phase (`createAgronomySystem`), market `createMarketSystem` runs the Night storage pass; `runNightAutomations` handles standing automation; `applyCropWorkOrderCompletion` is the completion dispatcher. |
| Persisted state | `field.cropStand` (`stage`, `gddAccrued`, `cumulativeQuality`, `biologicalYieldPerAcre`, `shatterPct`, `plantingYear`, `plantingDay`, `yieldPotentialPerAcre`), `field.fieldHistory`/`zoneHistories`, `field.weedSeedbank`, `field.compaction`, `field.soil`, `workOrders[].effectData`, inventory lots (`productId:'corn'`, `moisturePct`, `grade`, `storageStructureId`, `storageQuality`, `wetHoldingHours`, `grainTemperatureC`, `coStoredMateRiskIndexes`), `ledger`, `finance.cashCents`. |
| Observation / alert | `get_field_status` (`observability.ts`) publishes stage, `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended`, `infectionPressure`, `rotationPathogenPressure`, `frostDamagePct`, `floweringHotDays`, `waterStressKyDiagnostics`, `frostEscape`; `buildObservation` merges `allAlerts` from `observe-alerts.ts`; `get_upcoming_obligations` returns `plantingWindowDeadlines`. |
| Recovery action | `plant_field` with `replant:true`; `spray_field` after `scout_field`; `fertilise_field`; `irrigate_field`; `terminate_crop`; `manage_storage` `dry`/`dry_batch`/`aerate`/`bait`/`prep_bin`/`clean_bin`; `store_grain`; `get_replant_advice`; `get_corn_mrtn_n_rate_band`. |
| Buyer / disposal gate | `sell_spot`, `sell_direct`, `settle_elevator`/`haul_load`, `donate`; every lot path calls `effectiveGradeForLot`, `settledLotPriceCents`, `cropQualityRefusal`, `storagePestBuyerGate`, `lotSettlementGuard`/`lienSaleGuard`. `sell_product` redirects raw crop lots to `sell_spot`/`settle_elevator`. |
| Ledger / NAV settlement | `postLedgerEntry` (seed on dispatch, fuel/labour/repair, drying fee, storage fee, `crop_sales` on sale, `inventory` credit), `computeNav`/`forcedLiquidationBreakdown` (growing crop mark via `growingCropValueCents`), `assertStateInvariants` after each tick and on persisted reads. |
| Exact source symbol | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `#providerVisibleTools`, `#exportToolSchemas`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder`, `#plantingFrostAssessment`; `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `src/farmbench/tools/registry/storage.ts#storageToolEntries`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/plant`-zone path in `crop-zone-commit.ts`; `src/farmbench/engine/market-system.ts#createMarketSystem`. |
| Evidence class | `source-verified` (catalog values `committed-artifact`). |

## Reachability checks per prompt failure class

- **Late planting → frost/hail/heat kill at V6/VT/R1**: reachable. `plant_field`
  can be called on any day (outside catalog window is warned, not refused);
  `plantingFrostGate` only blocks on the *current* day's forecast. Later the
  agronomy tick calls `evaluateCropKillGates` with the field's frost minimum and
  `stageForStandGdd`, and `frostKillFactor` kills corn (hardiness +2 °C).
- **Crusting / cold seedbed / snow**: reachable; `plantingSeedbedAssessment`
  and `crustingEmergenceLossFraction` are live in `agronomy.ts` and
  `crop-zones.ts`; `soilTemperatureGate` is the published gate (corn 10 °C).
- **Drought/waterlogging**: reachable; `etWaterQualityFactor` reads the
  calibrated `WATER_STRESS_KY.corn` (overall 1.3, V6 0.4, VT_R1 1.5, R2_R5 0.8);
  `isTrafficable` and `dailyDenitrificationLossKgHa` consume wet soil state.
- **Nutrient neglect**: reachable; `fertilise_field` and `get_corn_mrtn_n_rate_band`
  (N reference 148 lb/ac) exist; `applyCropNutrientUptake` draws `nitrogenQuality`.
- **Insect/disease neglect**: reachable; `scout_field` is a real tool, and
  `PEST_PROFILES.corn_rootworm` and `gray_leaf_spot` have corn crop ids. Without
  scouting, `spray_field` may be refused on a first spray (`SCOUT_REQUIRED`).
- **Harvest timing/never harvest**: reachable; `harvest_field` needs a mature
  stand; there is no corn catalog-window gate (`harvestWindowBlock` covers only
  `dry_bean`, `sugar_beet` and year-offset windows), so late/early harvest and
  never-harvest are reachable.
- **Storage/moisture/mycotoxin**: reachable; `store_grain` accepts a wet lot into
  a compatible bin; Night prices shrink, heating and grade aging; `manage_storage`
  exposes all recovery actions.
- **Second season/rotation**: reachable; `plant_field` accepts a new crop after
  `terminate_crop` frees the field, and `plantingRotationQuality` reads history.

## Coverage caveats

- No dispatcher path was executed; reachability is proven by static source
  chaining only.
- `manage_storage` and `store_grain` are phase `M/A/E`; a Night-only caller
  cannot store grain, which is consistent with the phase clock.
- The default opening field has two zones, so the live planting path is the
  zoned fan-out; this is why F2 is a live-path finding, not a legacy edge case.
