# Stage 6: Label gates — weed-program farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`spray_field`, `activate_work_order` and harvest/re-entry paths; crop/stage windows, annual rate, buffer, wind, rainfast, PHI, REI, supervisor override and non-destructive recovery.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `spray_field` (`field_work`, M/A/E), `activate_work_order` | source-verified |
| Provider schema / fallback | `bufferM`, `strict`, `expiredStockOverride`, `reiOverride`, `harvestDay`, `plantBackElapsedDays` keys registered | source-verified |
| Dispatcher validation | `checkStandardSprayBlocks` refuses `PHI,REI,PLANT_BACK,BUFFER,CROP_UNLABELED`; strict mode adds rate/wind/pollinator cuts | source-verified |
| Handler | `applySprayLabelChecks` records advisory cuts once; `reiOverrideConsequence` prices worker injury (`crop-interventions.ts`) | source-verified |
| Engine mutation | REI/plant-back stamps written at completion (`crop-operations.ts:743-769`) | source-verified |
| Scheduler / Night caller | Harvest/re-entry reads consume the same stamps through `application-constraints.ts` | source-verified |
| Persisted state / invariants | Single-writer stamps with `Math.max` on plant-back | source-verified |
| Observation / alert | Specific `LABEL_VIOLATION` blocks and warning strings | source-verified |
| Ledger / NAV / scoring | Overrides post priced violations; non-destructive rejection preserves inventory | source-verified |

## Positive path

A label-clean pass books and activates; REI/plant-back are stamped so harvest and re-entry read the same truth.

## Negative / guard path

A buffer or plant-back breach refuses with `LABEL_VIOLATION`; a supervisor REI override applies a priced consequence rather than silently waiving the gate.

## Exact source citations

- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#checkStandardSprayBlocks`
- `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#reiOverrideConsequence`
- `src/farmbench/engine/crop-interventions.ts#reiOverrideConsequence`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
