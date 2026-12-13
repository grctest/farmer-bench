# Stage 09 - Harvest execution and quality grading (`oats`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** small-grain header on a calibrated combine inside `COMBINE_SETTING_WINDOWS`; `checkMachineConfigure`, `headerCoversCrop`, `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome` wired; integer bushels, 32 lb/bu, 16% severe gate, grade/dockage persisted; nutrient export reconciled; rejected work rolls back; 90 bu/ac ceiling bounds; straw byproduct real.

## Claimed behaviour

A real harvest should be machine-gated, produce a graded grain lot and a straw lot, and never mint on failure.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Machine configuration | Pass | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Header scope | Pass | `#headerCoversCrop`; `#headerMismatchOutcome` |
| Combine loss | Pass | `src/farmbench/engine/harvest.ts#combineLossFromSettings`; once-writer `#hasCombineLossApplied` |
| Rock ingestion | Pass | `#rockIngestionOutcome` (25,000c + 2 days downtime) |
| Apply path | Pass | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> `harvestToInventory` |
| Test weight / severe gate | Pass | `harvestTestWeightLbPerBu` (oats 32), 16% catalog gate -> sample |
| Nutrient export | Pass | `settleCropNutrientsAtHarvest` capped by soil pool |
| Rollback | Pass | order validation before lot creation |
| 90 bu/ac ceiling | Fail | no final clamp; establishment/seedbed/zone/variety factors can exceed 1 (`applyPlantCompletion`) |
| Straw lot | Pass (source) | `L-<order>-STRAW`, `straw-bedding`, `STRAW_BEDDING_CENTS_PER_KG`; sale via `sell_product` - not re-probed |

## Trace

`harvest_field` -> `createHarvestWorkOrder`/`createZonedHarvestWorkOrder` -> scheduler (`checkMachineConfigure`, header) -> completion -> `applyHarvestCompletion` -> combine/rock/grade/straw -> `harvestToInventory` -> grain and straw lots -> sale.

## Findings

- OA-03 (Medium): the 90 bu/ac ceiling is not a hard maximum.

## Notes

The straw lot is separate from the grain lot, so no double count was found. No runtime probe.
