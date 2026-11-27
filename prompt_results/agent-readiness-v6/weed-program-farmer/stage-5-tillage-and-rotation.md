# Stage 5 — Tillage and rotation

## Stage verdict

Partially functional. Tillage policy, rotation acceptance and weed-pressure quality factors now have live callers and reach grade/settlement; the seedbank read feeding pressure is subject to WF-02/WF-08 and no runtime confirmation exists (source-verified; runtime not re-probed).

## Scope

Trace `set_tillage_system`, `start_work_order operation=till` and `plant_field`; verify policy conflicts, residue/erosion/compaction effects, rotation history writes, diversity/penalty calculations and weed-pressure feedback into quality.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `set_tillage_system`, `plant_field` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; till work order via scheduler tools. | source-verified |
| Provider schema / fallback / aliases | `tillageSystem`, `cropId`, `fieldId` in fallback keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | field-work and planting work-order handlers. | source-verified |
| Engine mutation | `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement` / `#tillageSystemForbids`; `src/farmbench/engine/field-history.ts#rotationAcceptance`, `#plantingRotationQuality` (live callers in `crop-zones.ts:964`, `field-history.ts:454,473`); `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` (live caller at `crop-quality.ts:305`) and `#refinedRotationQualityFactor`. | source-verified |
| Scheduler / Night caller | `createAgronomySystem` recomputes residue/erosion/compaction each tick. | source-verified |
| Persisted state / invariants | `field.tillageSystem`, `field.cropStand.qualityHistory`, rotation history; `assertStateInvariants`. | source-verified |
| Observation | `buildObservation`, `get_field_status`. | source-verified |
| Ledger / NAV / scoring | Grade factor feeds harvest lot value via `src/farmbench/engine/crop-quality.ts`; `scoreFarmRun`. | source-verified |

## Positive path

The agent sets a tillage system consistent with policy, plants a diverse rotation, and `rotationAcceptance`/`plantingRotationQuality` write accepted history; `rotationWeedPressure` multiplies quality by `1 - 0.04*pressure`, lowering pressure after effective control.

## Negative / guard path

`tillageSystemForbids` rejects a conflicting system; a repeated monoculture lowers `plantingRotationQuality`; a saturated seedbank raises weed pressure and caps quality. No separate mobility defect was confirmed.

## Citations

`src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`, `#tillageSystemForbids`; `src/farmbench/engine/field-history.ts#rotationAcceptance`, `#plantingRotationQuality`; `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` (:305), `#refinedRotationQualityFactor`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`.

## Stage findings

Earlier "dead rotation helper" gaps are closed in current source (source-verified). The only residual is the accuracy of the upstream seedbank value (WF-02/WF-08).
