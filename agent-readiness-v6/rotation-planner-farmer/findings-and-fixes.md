# Findings and fixes — rotation-planner farmer (v6)

Severity-ranked, re-derived against current source only. No runtime probe was run; every finding is **source-verified, runtime not re-probed** (reference figures are **committed-artifact**). Prior v3/v4 IDs were used only as leads; three v4 items are visibly closed and not re-listed.

## Status summary

| ID | Severity | Stage | Status | One-line change |
|---|---|---|---|---|
| R-01 | High | 1/4 | still-open | No rotation readout; diversity index dead. |
| R-02 | High | 7 | still-open | Harvest history never feeds next planting. |
| R-03 | High | 7 | not verifiable | No rotation A/B; seed 1 negative. |
| R-04 | Medium | 2 | still-open | Crop-plan numeric aliases / amend forwarding. |
| R-05 | Medium | 2/6 | still-open | Crop-plan amendment silent replace. |
| R-07 | Medium | 5 | still-open | Zone history has no writer. |
| R-06 | Low | 3 | still-open | Acceptance advisory. |

## Severity-ranked table

| ID | Sev | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan |
|---|---|---|---|---|---|---|---|---|
| R-01 | High | 1/4 | No `get_field_rotation` tool or observation fields; `rotationDiversityIndex` has no caller. | `src/farmbench/engine/field-history.ts#rotationDiversityIndex` (`:128`) | Register `get_field_rotation` and add acceptance/diversity/years-since fields to `FieldObservation`; feed the index into `refinedRotationQualityFactor`. | Diverse plan raises a published quality factor. | Monoculture yields the low index and lower quality. | — |
| R-02 | High | 7 | `withPlantingHistoryQuality` is defined but never called. | `src/farmbench/engine/field-history.ts#withPlantingHistoryQuality` (`:465`) | Call it from `createPlantingWorkOrder` completion so harvest history sets initial crop quality. | A second-season planting inherits prior harvest quality. | A first-year field uses neutral initial quality. | — |
| R-03 | High | 7 | No diverse-versus-tight rotation counterfactual; seed 1 negative. | `docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | Publish a fixed-seed rotation counterfactual through `runLensCounterfactual`; keep floor calibration external. | Diverse sequence has higher NAV than tight under fixed seed. | Continuous corn incurs the published yield penalty. | — |
| R-04 | Medium | 2 | `record_crop_plan` reads numeric args camelCase-only. | `src/farmbench/tools/registry/field-work.ts` (`:1221`, `:1228`) | Use alias-aware numeric reads and reject zero/negative acre plans. | `planned_acres` binds the plan. | Zero acres returns `VALIDATION_ERROR`. | — |
| R-05 | Medium | 2/6 | Crop-plan replacement drops prior plan without revision/variance. | `src/farmbench/engine/crop-plan.ts#recordCropPlan` (`:171`) | Mirror `farm-plan.ts:110-143` with revision/supersedes and forward `amend` from the handler. | Amended plan records a variance reference. | An unamended second filing is rejected. | — |
| R-07 | Medium | 5 | `field.zoneHistories` has no writer from zone harvests. | `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone` (`:957`) | Write `field.zoneHistories` at zone harvest and call `rotationPenaltyForZone` in zone growth. | Zoned tight rotation incurs the acre-weighted penalty. | A fresh zone has neutral penalty. | — |
| R-06 | Low | 3 | `rotationAcceptance` is advisory (`accepted:true`). | `src/farmbench/engine/field-history.ts#rotationAcceptance` (`:74`) | Document as advisory or add an opt-in strict gate with a specific rejection code. | Strict mode refuses an out-of-ladder crop. | Advisory mode still plants with a warning. | — |

## Note on closed v4 findings

Visibly fixed in current source and not open here: `record_farm_plan amend:true` revision/invariant support (`farm-plan.ts:109`, `invariants-extra.ts:1324`), rotation acceptance and refined-quality live callers (`crop-zones.ts:966`, `agronomy.ts:1242`), and continuous-corn factor consumption (`yield.ts:85`).
