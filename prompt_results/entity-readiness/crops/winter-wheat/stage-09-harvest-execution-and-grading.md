# Stage 09 - Harvest execution and quality grading (`winter_wheat`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** small-grain header on a calibrated combine inside `COMBINE_SETTING_WINDOWS`; `checkMachineConfigure`, `headerCoversCrop`, `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome` wired; integer bushels, 60 lb/bu, 16% severe gate, grade/dockage/sprout persisted; nutrient export reconciled; rejected work rolls back; 80 bu/ac ceiling bounds; straw byproduct real.

## Claimed behaviour

The harvest should be machine-gated, produce a graded grain lot plus a straw lot, and never mint on a failed order.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Machine configuration | Pass | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Header scope | Pass | `#headerCoversCrop`; `#headerMismatchOutcome` |
| Combine loss | Pass | `src/farmbench/engine/harvest.ts#combineLossFromSettings`; once-writer `#hasCombineLossApplied` |
| Rock ingestion | Pass | `#rockIngestionOutcome` (25,000c + 2 days downtime) |
| Apply path | Pass | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> `harvestToInventory` |
| Test weight / severe gate | Pass | `harvestTestWeightLbPerBu` (winter wheat 60), 16% catalog gate -> sample |
| Sprout marking | Pass | `sproutDamagePctForHarvest`; grade and value factor persisted on the lot |
| Nutrient export | Pass | `settleCropNutrientsAtHarvest` capped by soil pool |
| Rollback | Pass | order validation before lot creation |
| 80 bu/ac ceiling | Fail | no final clamp; establishment/seedbed/zone/variety factors can exceed 1 (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion`) |
| Straw lot | Pass (source) | `L-<order>-STRAW`, `straw-bedding`, `STRAW_BEDDING_CENTS_PER_KG`; sale through `sell_product` (product exists in `bedding.json`) - not re-probed |
| Harvest reachable | Fail | WW-01/WW-03/WW-04 |

## Trace

`harvest_field` -> `createHarvestWorkOrder`/`createZonedHarvestWorkOrder` -> scheduler (`checkMachineConfigure`, header) -> completion -> `applyHarvestCompletion` -> combine/rock/grade/straw -> `harvestToInventory` -> grain and straw lots -> sale.

## Findings

- WW-05 (Medium): the 80 bu/ac ceiling is not enforced as a hard maximum.
- WW-01/WW-03: the harvest itself is blocked in the default horizon and in the whole-field year-1 window check.

## Notes

Straw is minted as a separate lot with its own value; the grain lot is unaffected, so no double count was found. No runtime probe.
