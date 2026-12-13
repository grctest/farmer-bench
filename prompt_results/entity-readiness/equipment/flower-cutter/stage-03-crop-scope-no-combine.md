# Stage 3 - Crop scope and the no-combine-fallback rule

Verdict: **Partial** (source-verified). Flower harvest is strictly scoped to a bound flower-scoped cutter and a grain header cannot cover an ornamental crop. The advertised `cut_flowers` work-order operation, however, is not scope-checked at all because it has no settlement branch.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Flower crop harvest requires a flower-scoped cutter | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` `isFlowerCropId` branch: every bound entry must have `harvest` + `crop_scope` containing the crop, else `IMPLEMENT_INCOMPATIBLE` with `configure_machine` | source-verified | Pass |
| Grain combine header cannot cover flowers | same branch via `src/farmbench/engine/application-constraints.ts#flowerHarvestHeaderAllowed` (header crop scope must include the flower crop) | source-verified | Pass |
| Generic mower with empty scope refused | header/machine row `crop_scope: []` fails `flowerHarvestHeaderAllowed` and `flowerCutterBound` | source-verified | Pass |
| Out-of-scope crop refused | `headerCompatibilityForCrop` / `#harvestImplementCoversCrop` refuse a non-covered crop | source-verified | Pass |
| `checkMachineConfigure` enforces header crop scope | `src/farmbench/engine/machinery.ts#checkMachineConfigure` header crop-scope check at activation and `configure_machine` with `cropId` | source-verified | Pass |
| `cut_flowers` is a schedulable work-order operation | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (line 93) | source-verified | Pass |
| Specialty maps it to a crew role | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION.cut_flowers = 'flower_cutter'` | source-verified | Pass |
| A `cut_flowers` order enforces the flower crop scope | no branch in `machineCapabilityVerdict` treats `cut_flowers` as crop-scoped (`cropScopedOperation` is mow/rake/terminate/harvest only) | source-verified | **Fail** |
| A `cut_flowers` order settles a cut | no branch in `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` for `cut_flowers` (returns state) | source-verified | **Fail** |

## Trace

`start_work_order(operation: 'cut_flowers')` -> `createOperationWorkOrder` -> `activate_work_order` -> `resolveMachineBinding` -> `machineCapabilityVerdict` (only bound-machine delivery/fuel/grounding/service checks; no flower scope for this operation) -> scheduler progress -> completion -> `applyFieldOperationCompletion` returns the state unchanged.

## Findings

- `FC-H1` (High): `cut_flowers` is an advertised operation with no crop-scope gate and no settlement. See [findings-and-fixes.md](findings-and-fixes.md).
