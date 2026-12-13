# Stage 09 - Harvest execution and quality grading (`sorghum`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** header whose scope covers sorghum (corn header lists it) on a calibrated combine inside `COMBINE_SETTING_WINDOWS`; `checkMachineConfigure`, `headerCoversCrop`, `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome` wired; integer bushels, 56 lb/bu, 18% severe gate, grade/dockage persisted; nutrient export reconciled; rejected work rolls back; 110 bu/ac ceiling bounds; a header documented as covering sorghum is accepted.

## Claimed behaviour

The harvest should be machine-gated, with the corn header accepted for sorghum and a real graded lot produced.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Machine configuration | Pass | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Header scope | Pass | `corn_header_8row.crop_scope` includes `sorghum` (`equipment.json` line 828); `#headerCoversCrop`; no mismatch penalty for a scoped header |
| Combine loss | Pass | `src/farmbench/engine/harvest.ts#combineLossFromSettings`; once-writer `#hasCombineLossApplied` |
| Rock ingestion | Pass | `#rockIngestionOutcome` (25,000c + 2 days downtime) |
| Apply path | Pass | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> `harvestToInventory` |
| Test weight / severe gate | Pass | `harvestTestWeightLbPerBu` (56), 18% catalog gate -> sample |
| Nutrient export | Pass | `settleCropNutrientsAtHarvest` capped by soil pool |
| Rollback | Pass | order validation before lot creation |
| 110 bu/ac ceiling | Fail | no final clamp; establishment/seedbed/zone/variety factors can exceed 1 (`applyPlantCompletion`) |

## Trace

`harvest_field` -> `createHarvestWorkOrder`/`createZonedHarvestWorkOrder` -> scheduler (`checkMachineConfigure`, header) -> completion -> `applyHarvestCompletion` -> combine/rock/grade -> `harvestToInventory` -> lot -> sale.

## Findings

- SG-03 (Medium): the 110 bu/ac ceiling is not a hard maximum.

## Notes

Sorghum uses the corn header legitimately; this was source-verified in the equipment catalog and the header capability check. No runtime probe.
