# Stage 09 - Harvest execution and quality grading

**Verdict: Partially functional.** The whole-field harvest is complete: header scope, combine settings, cracked-grain dockage, moisture, grade and nutrient export all settle in pounds. One Medium finding on the zoned path - the settlement the default opening uses - which omits the pollination value factor and the shared-Sclerotinia disease branch (SUF-04).

## Claim under test

A real harvest needs a header whose scope covers sunflower on a calibrated combine with settings inside `COMBINE_SETTING_WINDOWS`; `checkMachineConfigure`, `headerCoversCrop`, `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome` and `rockIngestionOutcome` must be wired; integer pound quantities, the 28-32 lb/bu basis, the 15% severe gate, grade/dockage on the lot, nutrient export reconciliation and rollback must hold, and the 2,200 lb/ac ceiling must bound the lot on the oilseed grading path.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Header scope covers sunflower | Live | `equipment.json:828` corn header scope includes sunflower; `harvest.ts#headerCoversCrop` / `headerMismatchOutcome` (18% loss + 5% dockage when mismatched) | source-verified |
| Machine configuration checked | Live | `machinery.ts#checkMachineConfigure` called by `machinery-configure.ts:225` and `registry-work-order-activation.ts:1482` (attachment fit, rating, combine bounds) | source-verified |
| Combine settings loss | Live | `harvest.ts#combineLossFromSettings` (concave/fan/speed/rotor) -> `combineLossPct`, dockage; `machinery-system.ts#applyCombineLoss` is the Night single-writer stamp (`hasCombineLossApplied`) | source-verified |
| Cracked-grain dockage | Live | `machinery.ts#crackedGrainDockPct` inside `combineLossFromSettings`; a cracked share > 8% downgrades the lot to `sample` | source-verified |
| Rock ingestion | Live | `harvest.ts#rockIngestionOutcome` = 25,000 c + downtime when no trap is engaged; sets `outOfService`/`readyTick` | source-verified |
| Integer pound quantities | Live | `harvestToInventory` rounds the harvested quantity and rejects unsafe integers; lot unit `lb`; `assertNonNegativeInteger` at sale | source-verified |
| 2,200 lb/ac ceiling bounds the lot | Live | `yieldPotential` uses `catalogMaxYield = yield_ceiling.quantity` (2,200) at planting; `biologicalYieldPerAcre` is capped at `yieldPotentialPerAcre` in `phenology.ts` | source-verified |
| Oilseed grading path | Live | `grainTestWeightBand` oilseed branch (28-32 band), `harvestGradeForCrop`, `grainMoistureBandsForCrop`, `soilGradingQualityFactor`; grade/dockage persisted on the lot | source-verified |
| Nutrient export reconciled | Live | `settleCropNutrientsAtHarvest` returns net export above in-season uptake, capped by the pool; residue returned to organic pools | source-verified |
| Rejected work rolls back | Live | Harvest effects settle in the dispatcher transaction; a settlement fault is recorded as `settlementFailedReason` plus one `CROP_SETTLEMENT_FAILED` notice instead of an illegal complete->failed transition or a minted lot | source-verified |
| Pollination value factor (whole field) | Live | `crop-completion-harvest.ts:1254` folds `harvestPollination` into `settledValueFactor` | source-verified |
| Pollination value factor (zoned) | **Missing** | `crop-zone-commit.ts#settleZonedHarvest` value factor is quality x disease x sprout x overN x contract; no pollination term (SUF-04) | source-verified |
| Sunflower Sclerotinia branch (whole field) | Live | `crop-completion-harvest.ts:1029` uses `dry_bean_sclerotinia`, the dry-bean spray window, protectant efficacy and a timing grade cap | source-verified |
| Sclerotinia branch (zoned) | **Missing** | `settleZonedHarvest` only branches for `winter_wheat`/`barley`; sunflower never enters a disease branch | source-verified |

## Finding

**SUF-04 (Medium) - zoned harvest settlement omits pollination value factor and sunflower Sclerotinia branch.** The zoned path is the default-opening path (fields carry zones from `scenario.ts#buildOpeningStripZonesForField`). For sunflower it settles moisture, exposure (bird/shatter), test weight, contract fallback and nutrient export, but not the hive-driven value factor nor the dry-bean-shared Sclerotinia disease loss/timing grade that the whole-field path applies. A hive investment or a missed protectant window is therefore not priced on the default path. Exact fix in `findings-and-fixes.md`.

## Trace

- Tool: `harvest_field` -> `registry-work-order-harvest.ts#createHarvestWorkOrder` -> scheduler dispatch -> `scheduler/index.ts#runScheduler` -> whole-field `crop-completion.ts#applyCropWorkOrderCompletion` -> `applyHarvestCompletion`; zoned -> `applyZoneDECommit` -> `settleZonedHarvest` -> `harvestZone`.
- Mutation: stand cleared/reset, inventory lot minted, soil nutrient pools debited, ledger for fuel/wear/labour.
- Persisted: `inventory` lot (grade, moisture, test weight, value, storage quality), `field.soil`, `fieldHistory`, harvest summary (`harvest-summary.ts#upsertHarvestSummary`) - the summary has no damage column yet (documented follow-up).
- Observation: `get_field_status` `explain` block; `manage_harvest` status returns harvest summaries.
- Invariants: inventory lot id uniqueness, non-negative quantities, cash = ledger, nutrient mass balance.
