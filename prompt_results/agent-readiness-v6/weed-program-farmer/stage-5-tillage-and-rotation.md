# Stage 5 — Tillage and rotation

**Verdict: Partially functional** (policy conflicts, per-tick residue/compaction,
rotation history writes and quality feedback are source-verified; no persona
runtime probe; one dead helper is documentation drift, not a broken loop).

`set_tillage_system` persists a published system on the field.
`createOperationWorkOrder` refuses a `till` order on `no_till`/`strip_till`.
`tillagePolicySettlement` is called from the per-tick agronomy field-weather pass,
so residue retention and compaction drift without a till pass; the scheduler
scales fuel and wear by the same policy's `fuelMultiplier`, and erosion by
`erosionMultiplier`. Planting writes bounded four-season history and seeds
rotation quality; `refinedRotationQualityFactor` (with `rotationWeedPressure`)
feeds the per-tick management quality channel that cumulates into harvest value.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `set_tillage_system` (order 24.5, `M/A/E`) validates against `isTillageSystem` and persists `field.tillageSystem` | `src/farmbench/tools/registry/field-work.ts` lines 1690–1719; `src/farmbench/engine/tillage-policy.ts#isTillageSystem` | source-verified |
| Publish policy table and forbidden operations (`no_till`/`strip_till` forbid `till` and `plow`) | `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`, `#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageSystemForbids`, `#tillageConflictReason` | source-verified |
| `till` order refused at creation with `TILLAGE_SYSTEM_CONFLICT`; contractor and co-op till paths apply the same gate | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` lines 967–977; `src/farmbench/tools/registry/machinery/hire-contractor.ts`; `src/farmbench/engine/coop-system.ts` | source-verified |
| `tillagePolicySettlement` has a live per-tick caller and writes residue/compaction; erosion uses `tillagePolicyFor(field).erosionMultiplier` | `src/farmbench/engine/agronomy-field-weather.ts#tillagePolicySettlement` call at line 157; `src/farmbench/engine/agronomy.ts` lines 1498–1515, 1577–1587; `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement` | source-verified |
| Fuel/wear for a till pass are scaled by `tillagePolicyFor(field).fuelMultiplier` in scheduler dispatch (not in `applyFieldOperationCompletion`) | `src/farmbench/engine/scheduler/index.ts` lines 2545–2571; `src/farmbench/engine/crop-operations.ts` line 1842 | source-verified |
| `rotationAcceptance` never refuses a planting (unless strict policy), returns `penaltyFactor` floored at 0.7; `plantingRotationQuality` is called by the planting work-order handlers | `src/farmbench/engine/field-history.ts#rotationAcceptance`, `#plantingRotationQuality`; `src/farmbench/tools/registry-work-order-planting.ts` lines 1537, 2112 | source-verified |
| Planting persists a four-season `(cropId, yearIndex)` history row; `refinedRotationQualityFactor` reads the last four seasons and feeds `managementQuality` | `src/farmbench/engine/field-history.ts#withFieldHistory`, `#ROTATION_INTERVAL_YEARS` owner `crop-quality.ts`; `src/farmbench/engine/agronomy.ts` lines 2035–2053; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` | source-verified |
| `rotationWeedPressure` compounds same-crop/row-crop pressure into that factor; zoned paths use `zonedRotationPenaltyFactor` | `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` (lines 1752–1777); `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor`; `src/farmbench/engine/spatial/grid-tick.ts` line 982 | source-verified |
| `tillageFuelMultiplier` is a dead helper; the same table value is read directly by the scheduler, so the effect is live despite the unused wrapper | `src/farmbench/engine/tillage-policy.ts#tillageFuelMultiplier` (no callers found) vs scheduler line 2552 | source-verified |

## Complete trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `set_tillage_system` — `fieldId`, `tillageSystem`/`system ∈ {no_till, strip_till, reduced, conventional, ridge}`; `plant_field` — `fieldId`, `cropId`, `seedUnits`, `acres`, `machineId`, `operatorId`, `zoneId`/`zones[]`; `start_work_order operation=till` — `depthCm`, `passes`. |
| Registration / availability predicate | `set_tillage_system` order 24.5, `plant_field` order 11, `start_work_order` order 10; phase as declared; no hidden prerequisite. |
| Handler | `set_tillage_system.invoke`; `createPlantingWorkOrder` and `createOperationWorkOrder` (till branch); `applyFieldOperationCompletion` till branch. |
| Engine mutation | Field strategy string; bounded history rows; residue/compaction/erosion values; initial stand quality from rotation. |
| Scheduler / Night caller | Agronomy per-tick system settles policy residue/compaction and erosion; scheduler posts till fuel/wear; completion applies residue retention and compaction relief. |
| Persisted state / invariants | `FieldState.tillageSystem`, `residueKgHa`, `compaction`, `fieldHistory`, `zoneHistories`; four-season bound and duplicate `(cropId, yearIndex)` guard; `assertTillageSystem` invariant. |
| Observation / alert | `get_field_status` describes management-zone seam; `get_crop_guide` publishes rotation hints; conflict notices name `set_tillage_system`. |
| Ledger / NAV settlement | Policy changes affect fuel/wear postings and quality → cumulative quality → growing-crop mark and graded lot value; no direct cash from the strategy itself. |
| Exact source symbol | `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`, `#tillageSystemForbids`, `#TILLAGE_POLICIES`; `src/farmbench/engine/field-history.ts#rotationAcceptance`, `#plantingRotationQuality`; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `#rotationWeedPressure`; `src/farmbench/engine/agronomy.ts` line 2038 |
| Evidence class | source-verified; runtime not re-probed |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | Both verbs registered once with closed schemas. |
| Reachable | Pass | No hidden state; till conflict has `set_tillage_system` recovery; history is written at planting. |
| Executed | Pass (static) | Live callers found for every settlement helper; runtime not re-probed. |
| Effective | Pass | Policy multipliers and rotation quality reach residue, compaction, erosion, fuel/wear and field quality. |
| Observable and recoverable | Pass | Conflicts report codes and enabling tools; rotation quality is visible through quality/advice reads. |
| Settled and durable | Pass (static) | Four-season history bound; field policy persists across years; invariants guard conflicts. |
| Repeatable and economical | Pass (technical) | Deterministic; persona economics unverified. |

## Stage findings

No stage-specific defect. Documentation drift noted: `lat.md/crops.md` attributes
fuel/wear policy scaling to `applyFieldOperationCompletion`, but the live scaling
is in `src/farmbench/engine/scheduler/index.ts` lines 2545–2571; the effect is
real, so this is not a functional finding. `tillageFuelMultiplier` has no caller.
