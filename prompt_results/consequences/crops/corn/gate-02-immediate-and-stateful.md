# Gate 2 — Immediate and stateful

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Pass.** Every corn trigger changes persisted field, stand, work-order,
inventory or ledger state on the same completion/tick; no trigger is a notice-only
no-op. (The unharvested-carryover gap is a persistence gap, see Gate 5.)

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening, full
observability, herd livestock detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon. Evidence class `source-verified`.

## Trace tuple

| Field | Live evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `terminate_crop`, `store_grain`, `manage_storage`, `sell_spot`, `settle_elevator`, `sell_direct`, `donate`, `scout_field`. |
| Registration / availability | `TOOL_REGISTRY` + `availableToolsForState` + `toolsForPhase`; all listed field/storage tools are registered and phase-gated as in Gate 1. |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder` / `#createZonedPlantingWorkOrder`; `registry-work-order-harvest.ts#createHarvestWorkOrder`; `registry-work-order-harvest.ts#createZonedHarvestWorkOrder`; `registry/storage.ts#storageToolEntries`; `registry/field-work.ts#fieldWorkToolEntries`. |
| Engine mutation | `crop-completion.ts#applyPlantCompletion` creates/changes `field.cropStand`; `crop-zone-commit.ts` writes zone stands and `writeZones`; `crop-completion-harvest.ts#applyHarvestCompletion`→`harvestToInventory` creates a lot and clears the stand; `phenology.ts#advanceCropStandTick` advances stage/GDD/quality/shatter; `agronomy.ts` kill gate sets `stage:'failed'`; `market-system.ts` Night pass mutates lot quantity/grade and posts storage losses; `storage-logistics.ts#transferGrainLot` persists bin identity. |
| Scheduler / Night caller | `scheduler/index.ts` completes active work orders and posts seed consumption; `runTick`'s agronomy system runs every phase; `createMarketSystem` runs on Night. |
| Persisted state | `field.cropStand`, `field.fieldHistory`, `field.zoneHistories`, `field.weedSeedbank`, `field.compaction`, `field.soil`, `workOrders`, `inventory`, `ledger`, `notices`. |
| Observation / alert | `buildObservation` projects field/crop state; `observe-alerts.ts` emits crust, frost, shatter, infection, storage aeration and wet-holding alerts; `get_field_status` exposes field/stand values. |
| Recovery action | `plant_field` replant; `manage_storage` `aerate`/`dry_batch`/`bait`/`prep_bin`; `terminate_crop`; `spray_field`. |
| Buyer / disposal gate | `effectiveGradeForLot` + `settledLotPriceCents` on every sale; `storagePestBuyerGate`, `lienSaleGuard`; `donate` writes off inventory without cash. |
| Ledger / NAV settlement | `postLedgerEntry` for seed, fuel/labour, storage/drying, `crop_sales`; NAV via `computeNav` / `forcedLiquidationBreakdown`; `assertStateInvariants`. |
| Exact source symbols | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/engine/harvest.ts#harvestToInventory`; `src/farmbench/engine/phenology.ts#advanceCropStandTick`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/storage-logistics.ts#transferGrainLot`; `src/farmbench/engine/market-system.ts#createMarketSystem`. |
| Evidence class | `source-verified`. |

## First persisted mutation per trigger

| Trigger | First persisted mutation | Exact anchor |
|---|---|---|
| `plant_field` corn in window | New `field.cropStand` with `cropId:'corn'`, `gddTarget:1425`, `baseTempC:10`, `upperTempC:30`, `plantingFitness`, `yieldPotentialPerAcre`, `plantingYear`/`plantingDay`; `field.initialQuality` and `fieldHistory` row (more on the marker gap below); seed inventory consumed and `seed` debit/cash credit on dispatch | `crop-completion.ts#applyPlantCompletion`; `crop-zones.ts#plantZone`; `scheduler/index.ts` seed settlement |
| Plant after Jun 5 or after final planting day | `plantingFitness` reduced by `calibratedPlantingYieldFactor` (whole-field) or `plantingDateYieldFactor` (zoned), plus `lateInsuranceFactor` 0.7 on the whole-field path; `cropStand.plantingFitness` persisted | `timing-curves.ts#calibratedPlantingYieldFactor`; `crop-completion.ts` lines ~840–900; `crop-zones.ts#plantZone` |
| Plant into frost forecast | `frostGate` requires override; if overridden, `failedStandRisk` 0.3 or 0.65 is persisted and `plantingFrostStandFails` rolls the seeded failure; whole-field settlement scales `populationFactor` by `1−failedStandRisk`; zoned settlement can mark the zone failed | `water-rights.ts#frostPlantingGate`; `registry-work-order-planting.ts` `plantingFrostAssessment`; `crop-completion.ts` `frostStandFailed`; `crop-completion-harvest.ts`/`crop-zone-commit.ts` |
| Cold seedbed / snow crusting | `predictedSeedQuality` from `germinationFactor`; `crustLossPct`/`emergedPlantsPerAcre` on the stand; `replantRecommended` when below the corn trigger | `registry-work-order-planting.ts#plantingSeedbedAssessment`; `timing-curves.ts#crustingEmergenceLossFraction`; `crop-zones.ts` / `agronomy.ts` |
| Standing frost at V6/VT/R1 | `cropStand.stage = 'failed'`, `deathCause:'frost'`, `dailyQuality = 0`, `cumulativeQuality <= 0.02` | `crop-kill-gates.ts#evaluateCropKillGates`; `agronomy.ts` failed-stand branch |
| Drought / heat | `qualityHistory` gain `waterQuality` / `thermalQuality`; `floweringHotDays` increments; stage-weighted Ky loss lands in `cumulativeQuality`; a heat-kill sets `stage:'failed'` | `agronomy.ts#etWaterQualityFactor`; `crop-kill-gates.ts`; `phenology.ts#advanceCropStandTick` |
| N/insect/disease neglect | `soil.nitrogenKgHa` drawn by crops and `nutrientQuality` reduced; `infectionPressure`/`leafWetnessHours` persisted; pest settlement `pestValueFactor` in harvest lot | `crop-nutrients.ts#applyCropNutrientUptake`; `agronomy.ts`; `pests.ts#advancePestPressure`/`diseaseInfectionPressure` |
| Late harvest | `cropStand.shatterPct` grows every Night after maturity; `harvest` scales `harvestedYieldPerAcre` by `calibratedShatterFactor` and `moistureCoupledHarvestLossPct`; `daysDelayed` persists via quality history | `phenology.ts#advanceCropStandTick` lines 859–868; `crop-completion-harvest.ts` lines ~877–900; `timing-curves.ts#shatterLossFactor` |
| Never harvest | Stand remains on the field (`stage:'mature'`), `shatterPct` increases, `field.cropStand` blocks `plant_field` with `FIELD_OCCUPIED`; no `unharvested_corn` row is written (F1) | `phenology.ts`; `registry-work-order-planting.ts` `FIELD_OCCUPIED`; `field-history.ts#UNHARVESTED_HISTORY_MARKERS` |
| Wet bin | `store_grain` sets `storageStructureId`, `storageQuality`, `wetHoldingHours`, `wetHoldingLimitHours`; Night updates loss, grade and `grainTemperatureC`/risk on the lot | `registry/storage.ts#storageToolEntries`; `drying.ts#wetHoldingClockAtHarvest`; `market-system.ts` Night pass; `drying.ts#mycotoxinRiskIndex` |
| Sale | Inventory quantity decremented, `crop_sales` credited, cash or receivables debited; settlement ticket posted | `markets.ts#sellSpotLot`; `elevator.ts#buildSettlementTicket`; `logistics.ts#settle_elevator` |

## Immediate statefulness notes

- No consequence is only a warning on a live path: the warning paths
  (`outsideCatalogWindowWarning`, planting `warnings`, `replantRecommended`) sit
  beside a real stand/quality/ledger mutation, except the missing unharvested
  marker (F1) and the zoned final-planting void gap (F2).
- `outsideCatalogWindowWarning` itself does not mutate state; it is an advisory
  attached to the tool result. The measurable consequence is in
  `plantingFitness`/coverage, not the warning text.
