# Stage 4 - Tillage interaction

Goal: `set_tillage_system` (`M/A/E`) and `start_work_order operation=till` (`M/A/E`), then bind through `activate_work_order`; trace `TILLAGE_POLICIES`/`tillagePolicyFor` and `applyFieldOperationCompletion` into residue, erosion, fuel/wear, compaction relief and no-till refusal; verify the public path rather than inventing a `till_field` tool.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tillage policy set | `set_tillage_system` entry in `src/farmbench/tools/registry/`, `M/A/E`; `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`, `#tillagePolicyFor` reads optional `field.tillageSystem` and defaults to conventional | source-verified |
| No `till_field` tool | tillage is a `start_work_order` operation (`op: 'till'`), bound by `activate_work_order` | source-verified |
| Completion handler | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` applies residue retention, cover termination, tillage policy scaling of fuel/wear | source-verified |
| No-till refusal | a `till` order on a no-till field is refused | source-verified |
| Residue / erosion | residue and erosion settle per tick from `tillagePolicySettlement` and `erosionLossKgHaPerYear` | source-verified |
| Compaction relief | tillage reduces compaction through the soil compaction updates on the completion path | source-verified |
| Fuel/wear once | posted per completed order keyed by order id | source-verified |
| Activation path | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` re-derives capacity and checks machine capability | source-verified |

## Trace

`set_tillage_system` -> `field.tillageSystem` -> `tillagePolicyFor` -> `start_work_order op=till` -> `activate_work_order` -> scheduler dispatch -> `applyFieldOperationCompletion` -> residue/erosion/fuel/wear/compaction settles once -> persisted field state. There is no separate till tool; the generic work-order path is the public surface.

## Verdict

Functional (source-verified).
