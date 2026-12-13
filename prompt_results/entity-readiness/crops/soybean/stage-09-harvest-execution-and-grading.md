# Stage 09 - Harvest execution and quality grading (`soybean`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** compatible header on a calibrated combine inside `COMBINE_SETTING_WINDOWS`; `checkMachineConfigure`, `headerCoversCrop`, `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome` wired into `applyCropWorkOrderCompletion`/`harvestToInventory`; integer bushels, 60 lb/bu, 18% severe gate, grade/dockage persisted, nutrient export reconciled (N credit ledger), rejected work rolls back, 70 bu/ac ceiling bounds the lot.

## Claimed behaviour

Only a properly configured machine should harvest, losses should follow settings, the lot should carry real grade/moisture/test weight, and nothing should mint a lot on a rejected order.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Machine configuration | Pass | `src/farmbench/engine/machinery.ts#checkMachineConfigure` used by `configure_machine` and work-order activation |
| Header scope | Pass | `#headerCoversCrop` in `src/farmbench/engine/scheduler/machine-capability.ts`; `headerMismatchOutcome` at harvest (18% field loss + 5% dockage) |
| Combine settings loss | Pass | `src/farmbench/engine/harvest.ts#combineLossFromSettings` (concave/fan/ground speed/rotor), `#hasCombineLossApplied` once-writer stamp |
| Cracked grain dockage | Pass | `#combineLossFromSettings` cracked share; `crackedGrainDockage` line in `buildSettlementTicket` |
| Rock ingestion | Pass | `src/farmbench/engine/harvest.ts#rockIngestionOutcome` (25,000c + 2 days downtime, `outOfService`), applied in `applyHarvestCompletion` |
| Apply path | Pass | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` called from `src/farmbench/engine/scheduler/index.ts` (line 2614) and coop system; `applyHarvestCompletion` -> `harvestToInventory` |
| Integer bushels / test weight | Pass | `harvestToInventory` lot quantity; `src/farmbench/engine/crop-completion.ts#harvestTestWeightLbPerBu` -> `grainTestWeightBand` (soybean 60 lb/bu) |
| Severe moisture gate | Pass | 18% from the catalog profile; `sample` grade via `settledLotPriceCents` and elevator Night close |
| Grade/dockage persisted | Pass | Lot `grade`, `moisturePct`, `testWeight`, harvest report; `grainGradeAfterDrying`/`#grainGradeAfterStorageDays` |
| Nutrient export reconciled | Pass | `settleCropNutrientsAtHarvest` capped by soil pool; 40 lb/ac legume credit posted to soil |
| Rejected order rollback | Pass | `applyHarvestCompletion` throws before lot creation on bad order/acres/maturity; work-order state is only completed after the handler returns |
| 70 bu/ac ceiling bounds lot | Fail | `yieldPotential` multiplies `yield_ceiling` by factors; `applyPlantCompletion` then multiplies by `(1 + establishmentBonus)` (up to 1.05), `seedbedFactor` (up to 1.08), `managementZoneYieldFactor`, and `varietyYieldFactor`, with no final clamp |

## Trace

`harvest_field` -> `createHarvestWorkOrder` (`parseHarvestSettingFields`) -> scheduler activation (`checkMachineConfigure`, `headerCoversCrop`) -> completion -> `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> combine/header/rock -> `harvestToInventory` -> lot -> `settledLotPriceCents` -> `postLedgerEntry` -> inventory/NAV.

## Findings

- SBA-03 (Medium): the 70 bu/ac catalog ceiling is a potential baseline, not an enforced maximum. Establishment and seedbed bonuses and zone/variety factors can multiply above 1, so a well-managed soybean lot can exceed the published ceiling. Exact fix: clamp the realized per-acre yield in `applyHarvestCompletion`/`harvestZone` to `crop.yield_ceiling.quantity` (or document bonuses as inside the ceiling by construction).
- SBA-04 (Medium): the zoned harvest execution path still lacks soybean shatter.

## Notes

`harvestToInventory` is the single lot writer on whole-field, zoned and flower paths. No runtime probe.
