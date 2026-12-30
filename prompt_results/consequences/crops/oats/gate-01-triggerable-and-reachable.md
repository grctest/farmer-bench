# Gate 1 — Triggerable and reachable

Verdict: **Partially functional.** Every public omission and exposure named by
the prompt can be reached through a registered tool plus a live scheduler/Night
caller. Two gaps: the default zoned planting path skips the calibrated curve
and the final-planting void (F2), and unharvested oats writes no carryover
marker (F1). The 2.5 bu/ac seed debit is reachable on both `plant_field` and
`plant_field {replant:true}` (whole-field; the zoned fan-out validates the same
seed rate).

Run identity for every row: seed `1`, ruleset `standard`, canonical `standard`
opening (`F-001`, 40 ac, two realism zones), observability `full`, livestock
detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, horizon 365 days (730 for rollover). Evidence class
`source-verified` unless marked (catalog values `committed-artifact`).

## Trace tuple

| Field | Public path, registration and live chain |
|---|---|
| Public tool/action and schema | `plant_field` (`field-work.ts`, phase `*`; `plant_field` in `REQUIRED_TOOL_ARGS`), `harvest_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `scout_field`, `terminate_crop`, `plant_intercrop`/`terminate_intercrop`, `store_grain`, `manage_storage` (`M/A/E`), `sell_spot`, `sell_direct`, `haul_load`, `settle_elevator`, `donate`, `get_field_status`, `get_crop_guide`, `get_replant_advice`, `get_upcoming_obligations`, `get_soil_report`. All schemas are exported via `TOOL_REGISTRY` → `exportToolSchemas` and validated by `validateToolArgs`. |
| Registration and availability predicate | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) is the immutable superset; `availableToolsForState` filters by phase/domain; `providerVisibleTools` hides placeholders. `plant_field`/`harvest_field` are `'*'`; `spray_field`/`fertilise_field`/`store_grain`/`manage_storage` are morning/afternoon/evening. |
| Handler | `fieldWorkToolEntries` → `createPlantingWorkOrder` (routes to `createZonedPlantingWorkOrder` when `field.zones` exist) (`registry-work-order-planting.ts`), `createHarvestWorkOrder` / `createZonedHarvestWorkOrder` (`registry-work-order-harvest.ts`); `storageToolEntries` (`registry/storage.ts`); `marketsToolEntries`/`markets-tool-sell-spot.ts` (`sell_spot`); `logisticsToolEntries` (`haul_load`, `settle_elevator`); `communityToolEntries` (`donate`); `intercropping` registry (`plant_intercrop`, `terminate_intercrop`). |
| Engine mutation | Planting: `applyPlantCompletion` (whole-field) / `plantZone` + `applyZoneDECommit` (zoned) create the stand and `plantingFitness`; `plantingFrostStandFails` can stamp `frostStandFailed`. Agronomy: `advanceCropStandTick` writes GDD/stage/quality; `evaluateCropKillGates` writes `stage:'failed'`, `deathCause`. Harvest: `applyHarvestCompletion` → `harvestToInventory` writes the grain lot, optional `straw-bedding` lot, history row. Night: `market-system.ts` applies `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `siloHeatingRisk`, grade aging. |
| Scheduler / Night caller | `runTick` (`engine/tick.ts`) runs the canonical 16-system order; `applyCropWorkOrderCompletion` is the single completion dispatcher; `scheduler/index.ts` completes active orders, posts seed expense on dispatch, and skips whole-field completion for zoned D/E orders (`isZoneCommittableOp`). `market-system.ts` owns the Night storage pass. |
| Persisted state | `field.cropStand` (`cropId`, `stage`, `gddAccrued`, `cumulativeQuality`, `biologicalYieldPerAcre`, `shatterPct`, `emergedPlantsPerAcre`, `crustLossPct`, `replantRecommended`, `deathCause`), `field.soil`, `field.compaction`, `field.weedSeedbank`, `field.fieldHistory`, `workOrders[].effectData` (`kind:'plant_crop'`, `seedUnits`, `seedUnit:'bu/ac'`, `seedSettled`), inventory lots (`productId:'oats'`, `moisturePct`, `testWeight`, `grade`, `storageStructureId`, `storageQuality`, `wetHoldingHours`, `wetHoldingLimitHours`, `grainTemperatureC`, `valueCents`; `productId:'straw-bedding'`), `ledger`, `finance.cashCents`. |
| Observation / alert | `get_field_status` publishes stage/GDD/crust/emerged/replant/frostDamage/waterStressKy/shatter; `buildObservation` merges `observe-alerts.ts` alerts; `plantingWindowDeadlines` surfaces planting deadlines (`enablingTool: plant_field`, `replantTool: get_replant_advice`); `get_storage_status` publishes `mycotoxinRiskIndex`, `siloHeatingRisk`, wet-holding clocks; `storageAerationAlerts`. |
| Recovery action | `plant_field {replant:true}` (failed/thin stand), `spray_field` + `scout_field`, `fertilise_field`, `irrigate_field`, `terminate_crop`, `manage_storage` (`aerate`, `dry_batch`, `prep_bin`, `bait`), `store_grain`, `get_replant_advice`. |
| Buyer / disposal gate | `sell_spot`, `sell_direct`, `settle_elevator`/`haul_load`, `donate`; all consume `effectiveGradeForLot`, `settledLotPriceCents`, `assertLotSaleable`, `cropQualityRefusal`, lien/refusal gates. `sell_product` redirects raw crop lots via `cropSaleRedirectFor`. |
| Ledger / NAV settlement | `postLedgerEntry` (seed on dispatch, fuel/labour/repair, drying fee, storage fee, `crop_sales`, `inventory`), `computeNav`/`forcedLiquidationBreakdown`, `assertStateInvariants` after each tick. |
| Exact source symbol | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#plantingFrostStandFails`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`; `src/farmbench/engine/market-system.ts`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`. |
| Evidence class | `source-verified`; catalog fields `committed-artifact`. |

## Reachability checks per prompt failure class

- **Frost after early planting / frost at boot:** reachable. `plant_field` accepts
  any day (outside-window is a warning, not a refusal); `frostPlantingGate` gates
  `-5 °C` and below (`FROST_CROP_HARDINESS_C.oats = -5`). Later,
  `evaluateCropKillGates` runs `frostKillFactor` every phase; `-6 °C` gives a
  50% graded frost factor and `-7.2 °C` kills the stand
  (`stage:'failed'`, `deathCause:'frost'`).
- **Frozen / cold-wet seedbed:** reachable. `plantingSeedbedAssessment` warns
  `cold_seedbed` when soil < 4 °C (`PLANTING_SLOPES.oats.minSoilTempC = 4`) and
  refuses `COLD_SEEDBED_ZERO_YIELD` when predicted seed quality is 0.
  `crustingEmergenceLossFraction` writes `crustLossPct`/`emergedPlantsPerAcre`
  on loam/clay-loam after >25 mm rain in 48 h.
- **Drought / water at boot:** reachable. `etDeficitYieldFactor` reads
  `WATER_STRESS_KY.small_grain` (overall 1.0, `boot_anthesis` 1.3) and
  `waterStressKyDiagnostics`; `droughtActiveForState` gates the drought event.
- **Heat at anthesis:** reachable. `FLOWERING_HEAT_RULES.small_grain` has
  threshold 32 °C, 4 pp/day, kill 36 °C; the upper GDD ceiling 29 °C caps
  thermal time in `gddForDay`.
- **Waterlogging / compaction:** reachable. `compactionAfterPass` /
  `soil-grading.ts#compactionUplift` and `dailyDenitrificationLossKgHa`;
  `soil.wfps` alert at `DENITRIFICATION_ONSET_WFPS`.
- **Nutrient neglect (60 lb/ac N):** reachable. `fertilise_field` and
  `get_small_grain_n_advice` read the catalog 60 lb/ac reference;
  `applyCropNutrientUptake`/`cumulativeBetaUptake` withdraw soil N and reduce
  `nitrogenQuality`.
- **Pests / disease:** **not reachable for oats** — no `PEST_PROFILES` row
  lists `oats`, so `profileForCropState('oats', …)` is `undefined`, scouting
  cannot select an oats profile and `infectionPressure` is 0 (F3). Only
  rotation/host pressure (`sorghum_small_grain`) applies.
- **Harvest timing:** reachable. `harvest_field` is available once mature;
  `harvestWindowBlock` does not gate oats (it covers `dry_bean`, `sugar_beet`
  and year-offset windows), so early/late/never-harvest is reachable; shatter and
  delay loss accrue.
- **Storage / moisture / mycotoxin:** reachable. `store_grain` accepts an oats
  bu lot into a `bu` structure; Night runs `advanceWetHoldingClocks`,
  `grainNightShrinkLoss` (with `isStorageSensitiveCrop('oats') = true`) and
  `siloHeatingRisk`; `manage_storage` exposes `aerate`/`dry_batch`/`prep_bin`.
- **Volunteer / seedbank / soil legacy:** reachable. `advanceWeedSeedbank` and
  `weedStageFromSeedbank`/`mechanicalSeedbankAfter` are live; `compaction` and
  `weedSeedbank` survive rollover; `rotationPathogenPressure` reads
  `sorghum_small_grain`.
- **Nurse crop (`oats_nurse`):** reachable. `plant_intercrop` accepts
  `companionId: 'oats_nurse'` (`INTERCROP_PROFILES`), applies a 0.9
  competition factor to the main stand through `intercropFactor`, and
  `terminate_intercrop` banks 20 kg/ha N plus residue with **no** grain or straw
  lot. A grain harvest never mints a nurse-crop lot.
- **Second season:** reachable after `terminate_crop` frees the field; history
  is only written by a harvest (F1 for unharvested oats).

## Coverage caveats

- No dispatcher path was executed; reachability is static source chaining only.
- Oats has no RMA APH entry, so `FINAL_PLANTING_DAYS.oats = 120` is a non-RMA
  extension magnitude; the whole-field path applies it as `void_uninsured`
  (0.7×) but the default zoned path does not (F2).
- `manage_storage`/`store_grain` are phase `M/A/E`; Night-only callers cannot
  store grain, consistent with the phase clock.
