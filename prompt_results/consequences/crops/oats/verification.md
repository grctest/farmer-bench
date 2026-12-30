# Verification — oats

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
**No runtime probe was run.** No fixed-seed dispatcher probe, test, lint,
typecheck, `lat check`, full check chain or live provider was executed. No
operator authorization was exercised. Every claim in this folder is
`source-verified` unless marked `committed-artifact` (shipped catalog JSON) or
`historical` (prior report lead).

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening
(`F-001`, 40 ac, two realism strip zones), observability `full`, livestock
detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon (730 for rollover assertions). Repeats at seeds
`2`/`3` and `realism_v1` cool-site/wet-harvest seams were **not executed**.

## Source symbol anchors

All prompt anchors were resolved for file presence, symbol presence and
identifier occurrences across `src/farmbench/**/*.ts`. Result: **0 missing
files, 0 missing symbols** (121 backticked anchor tokens; the one bare
`grain-handling.ts` shorthand resolves to
`src/farmbench/catalog/grain-handling.ts`). Two cited symbols are not exported
from the named file and are reported as documentation hygiene (F8):

- `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` — module-internal
  const (present and used; not exported).
- `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`
  — re-exported from `src/farmbench/tools/harvest-gates.ts` (present and live).

| Anchor | Present | Exported | Note |
|---|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | yes | yes | line 19 |
| `catalog/crops.ts#findCropDefinition` | yes | yes | line 236 |
| `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` | yes | yes | includes `oats` |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | includes `oats` |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | 2.5 bu/ac × 32 × 15,500 |
| `catalog/seed-populations.ts#SEED_BUSHEL_CROP` | yes | **no** | F8 |
| `catalog/grain-handling.ts` | yes | file | oats profile present |
| `engine/scenario.ts#buildStartingState` | yes | yes | F-001 40 ac + 2 zones |
| `tools/work-order-planning.ts#plantingWindowsForCrop` | yes | yes | |
| `tools/work-order-planning.ts#plantingWindowDeadlines` | yes | yes | |
| `tools/work-order-planning.ts#outsideCatalogWindowWarning` | yes | yes | |
| `tools/work-order-planning.ts#plantingFrostStandFails` | yes | yes | |
| `tools/registry-work-order-planting.ts` | yes | file | |
| `engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | oats optimalDay 100 |
| `engine/timing-curves.ts#plantingDateYieldFactor` | yes | yes | live on zoned path |
| `engine/timing-curves.ts#calibratedPlantingYieldFactor` | yes | yes | live on whole-field path |
| `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` | yes | yes | `spring_grain` 91–115 |
| `engine/timing-curves.ts#calibratedPlantingCropForCrop` | yes | yes | oats → `spring_grain` |
| `engine/timing-curves.ts#soilTemperatureGate` | yes | yes | min 4 °C |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | oats 120 |
| `engine/timing-curves.ts#finalPlantingCoverage` | yes | yes | |
| `engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | yes | yes | 0.7 |
| `engine/timing-curves.ts#crustingEmergenceLossFraction` | yes | yes | |
| `engine/timing-curves.ts#replantTriggered` | yes | yes | 1,054,000 / day 130 |
| `engine/timing-curves.ts#replantEconomics` | yes | yes | |
| `engine/timing-curves.ts#frostKillFactor` | yes | yes | |
| `engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | |
| `engine/timing-curves.ts#MULCH_BONUS_CROPS` | yes | yes | includes `oats` |
| `engine/phenology.ts#createCropStand` | yes | yes | |
| `engine/phenology.ts#gddForDay` | yes | yes | 4.4/29 |
| `engine/phenology.ts#stageForStandGdd` | yes | yes | |
| `engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | |
| `engine/phenology.ts#predictedFloweringDayFor` | yes | yes | |
| `engine/yield.ts#WATER_STRESS_KY` | yes | yes | `small_grain` 1.0/1.3 |
| `engine/yield.ts#waterStressFactor` | yes | yes | advisory only |
| `engine/yield.ts#nitrogenStressFactor` | yes | yes | |
| `engine/yield.ts#diseaseSeverityYieldFactor` | yes | yes | |
| `engine/yield.ts#hailDamageFactor` | yes | yes | |
| `engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | |
| `engine/soil.ts#dailyDenitrificationLossKgHa` | yes | yes | |
| `engine/soil.ts#advanceWeedSeedbank` | yes | yes | |
| `engine/application-constraints.ts#weedStageFromSeedbank` | yes | yes | |
| `engine/application-constraints.ts#mechanicalSeedbankAfter` | yes | yes | |
| `engine/agronomy.ts#weededRecently` | yes | yes | |
| `engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | `sorghum_small_grain` |
| `engine/soil-grading.ts#compactionUplift` | yes | yes | |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | |
| `engine/harvest.ts#harvestToInventory` | yes | yes | |
| `engine/harvest.ts#combineLossFromSettings` | yes | yes | |
| `engine/harvest.ts#rockIngestionOutcome` | yes | yes | |
| `engine/harvest.ts#drydownMoisture` | yes | yes | |
| `engine/harvest.ts#moistureDiscountCents` | yes | yes | |
| `tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` | yes | re-export | F8 |
| `engine/run-config.ts#requiredHarvestHorizonDays` | yes | yes | |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | |
| `engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | yes | yes | |
| `engine/timing-curves.ts#shatterLossFactor` | yes | yes | |
| `engine/timing-curves.ts#lodgingLossFactor` | yes | yes | advisory |
| `engine/timing-curves.ts#contractSettlementMode` | yes | yes | |
| `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes | 0.8 |
| `engine/drying.ts#estimateDrying` | yes | yes | |
| `engine/drying.ts#safeStorageMoisture` | yes | yes | |
| `engine/drying.ts#mycotoxinRiskIndex` | yes | yes | |
| `engine/drying.ts#aerationEquilibriumMoisturePct` | yes | yes | |
| `engine/drying.ts#grainNightShrinkLoss` | yes | yes | |
| `engine/drying.ts#binEntryAllowed` | yes | yes | |
| `engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | |
| `engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | |
| `engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | |
| `engine/storage-logistics.ts#binSpoilageLossBu` | yes | yes | |
| `engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes | F4 |
| `engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | 1.5× |
| `engine/crop-quality.ts#specialtyCropEconomicsBand` | yes | yes | |
| `engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes | yes | |
| `engine/pests.ts#advancePestPressure` | yes | yes | no oats |
| `engine/pests.ts#diseaseInfectionPressure` | yes | yes | no oats |
| `engine/pests.ts#pestSettledValueFactor` | yes | yes | no oats |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | |
| `engine/elevator.ts#buildSettlementTicket` | yes | yes | |
| `engine/observe.ts#buildObservation` | yes | yes | |
| `engine/tick.ts#runTick` | yes | yes | |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | |
| `engine/scoring.ts#computeNav` | yes | yes | |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | |
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | |
| `tools/registry.ts#exportToolSchemas` | yes | yes | |

## Source-derived arithmetic (not a probe)

| Check | Arithmetic | Conclusion |
|---|---|---|
| Seed capacity | `2.5 bu/ac × 32 lb/bu × 15,500 seeds/lb = 1,240,000 seeds/ac` | Matches `REPLANT_TRIGGERS.oats.targetPlantsPerAcre` and the 500k–1.8M band |
| Final stand | `1,240,000 × 0.85 = 1,054,000 plants/ac` | Matches `REPLANT_TRIGGERS.oats.thresholdPlantsPerAcre` |
| Opening seed debit (40 ac) | `2.5 × 40 = 100 bu` = `3,200 lb`; at 45¢/bu = `4,500¢` | Seed is bushels, not 56/60 lb |
| Gross ceiling | `40 ac × 90 bu/ac × 400¢ = 1,440,000¢` | Catalog-derived |
| Oats mould coefficient | `0.02 × (15/13) × (50/32) = 0.03606` | Higher than the default 0.02 |
| Test weight band | `base = 32`; derived `30 + 6q` (30–36); `minTestWeight = 30`; top floor `min(58, 32) = 32` | `light test weight` unreachable (F6) |
| Moisture ceiling | `min(15.5, ideal max 13) = 13` | Harvest above 13% is `high moisture` |
| Zoned vs whole-field fitness (Jan day 124) | whole: `0.97 × 0.7 = 0.679` (void); zoned: `1 − 24×0.005 = 0.88` | Default path differs (F2) |
| Contract fallback | `0.8 ×` lot value when no signed buyer | Oats in `CONTRACT_DISCOUNTED_CROPS` |

## `lat.md` docs read (implementation map)

- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`.
- Relevant corroboration: `lat.md/crops.md` ("oats weighs 32 lb/bu"),
  `lat.md/core-primitives.md` (`BUSHEL_WEIGHT_POUNDS` includes oats 32),
  `lat.md/crop-operations.md` (storage/drying/bin prep), `lat.md/testing.md`.
- Root `README.md` and `CHANGELOG.md` read; status was never taken from prior
  `prompt_results/`, `plans/`, `deferred/` or old prompt prose.

## Replay / year-boundary assertions (source-level, not executed)

| Assertion | Verification |
|---|---|
| Seed debit once under duplicate completion | `input-market.ts#consumeSeedInventoryForPlantOrder` returns `ALREADY_CONSUMED` for a repeated `workOrderId`; scheduler skips when `seedSettled === true`; `markPlantingSeedSettled` sets it |
| Harvest lot minted once | `harvestToInventory` is the only mint choke point; scheduler completes order once; lot id/order completion guarded |
| Straw lot once | one `straw-bedding` lot appended per `applyHarvestCompletion` when `straw_yielding` |
| Drying/aeration cost once | `dryingFeePaidCents` / `reconditionedQuality` stamps prevent double-grade; each call posts its own ledger row |
| No phantom grain/straw from nurse crop | `terminateIntercrop` mutates soil N and residue only; no inventory append |
| 365-day stand persistence | `advanceFieldCrop` keeps `cropStand`; day-365 Night backfill writes a no-yield history row for marked crops (not oats, F1) |
| 730-day durability | ledger/inventory/field state are carried; `assertStateInvariants` after each tick; no reset path found |
| Replay determinism | seeded `uniform(seed, stream, …)` draws; persisted `seedSettled` / `workOrderIds` / `wetHoldingHours` prevent double-post |

## Explicit non-re-probed statements

- No tool invocation, scheduler run, Night pass or observation build was
  executed in this audit.
- No runtime cost, yield, NAV or score in this folder was measured. All numbers
  are source-derived arithmetic and marked as such.
- Seed repeats `2`/`3`, `realism_v1` cool-site and wet-harvest seams, and the
  730-day actual rollover were not executed.
- No tests, lint, typecheck, `lat check`, full check chain or live provider was
  run; no operator authorization was requested.

## Files inspected

Prompt-anchor files (34) plus: `engine/crop-completion-harvest.ts`,
`engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/market-system.ts`,
`engine/crop-zones.ts`, `engine/crop-zone-commit.ts`,
`engine/crop-kill-gates.ts`, `engine/weather.ts`,
`engine/field-history.ts`, `engine/scheduler/carry-over.ts`,
`engine/scheduler/index.ts`, `engine/input-market.ts`,
`engine/intercropping.ts`, `engine/automation-effects.ts`,
`engine/crop-valuation.ts`, `tools/harvest-gates.ts`,
`tools/registry/storage.ts`, `tools/registry/markets-tool-sell-spot.ts`,
`tools/registry/intercropping.ts`, `catalog/data/crops/oats.json`,
`catalog/data/grain-handling.json`, `catalog/data/products/seed.json`,
`catalog/data/crops/winter_wheat.json`, `catalog/data/crops/corn.json`.
