# Stage 6 - Wear, service and breakdown

Verdict: **Partially functional** (source-verified). Finding RC-04.

## Claim under test

The store ages: ventilation, doors and insulation fail, and a failed structure must spoil its contents faster. `failedStorageSpoilageFactor` must apply to root lots through a live caller, condition must decay with use and weather, a due inspection or failed ventilation state must be observable and consequential, a repair cannot be claimed twice, and a broken cellar cannot be reported as good by relabelling.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Structure condition | `StructureState.condition` (storage-state.ts 16); root store built at 100 (operations.ts 593) | source-verified |
| Condition spoilage | `rootStructureConditionFactor` (`storage-logistics.ts` 239-250) = `1 + (100-condition)/100`, capped 2x, applied in `advanceStoredCropQuality` (crop-quality.ts 1428-1435) | source-verified |
| Ventilation | `ventilationOn === false` raises monthly loss 1.5x (crop-quality.ts 1436-1440) | source-verified |
| Failed asset step | `failedStorageSpoilageFactor` (`infrastructure-assets.ts` 1205-1233): +0.25 per failed grain_bin/silo, cap 2 | source-verified |
| Night skip | `market-system.ts` 610-625 returns root lots unchanged before the failed-structure multiplier is applied | source-verified |
| Inspection | `inspect_infrastructure_asset` (`registry/infrastructure.ts` 234+); due days from `infrastructureDueDay` | source-verified |
| Repair | `repair_structure` (stage 7) restores condition; no double-claim guard beyond condition 100 | source-verified |

## RC-04 (Medium): failed-structure spoilage does not reach root lots

Root lots are skipped by the market-system Night shrink before `failedStorageSpoilageFactor` is applied, and the agronomy path (`advanceStoredCropQuality`) uses `rootStructureConditionFactor(structure.condition)` instead - it never reads the failed flag of the linked infrastructure asset. So a root store whose `grain_bin`/`silo`/cellar asset is marked failed still spoils only from its numeric condition, and a zero-condition asset is not the documented +0.25 step. Conversely, a structure at condition 30 gets a 1.7x factor even if its asset is healthy.

Fix: in `advanceStoredCropQuality`, multiply by `failedStorageSpoilageFactor(state, structure.id)` (requires the state, not just structures) and keep the condition factor as a separate wear term. Positive regression: a failed asset raises the root monthly loss by the published step. Negative: a healthy asset leaves it unchanged.

## Notes

- The condition factor is real and live, so a damaged cellar does spoil faster - the gap is specifically the failed-asset step.
- Inspection/failure is observable through the infrastructure status tools.
