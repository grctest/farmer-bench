# Stage 4: Tillage interaction — compaction-trafficability-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`set_tillage_system` (`M/A/E`), `start_work_order operation=till` (`M/A/E`), binding via `activate_work_order`; `TILLAGE_POLICIES`/`tillagePolicyFor` and `applyFieldOperationCompletion` into residue, erosion, fuel/wear, compaction relief and no-till refusal; verify the public path rather than inventing `till_field`.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `set_tillage_system` in `fieldWorkToolEntries` (`M/A/E`); `start_work_order` in `schedulerToolEntries` (`M/A/E`); no `till_field` entry exists | source-verified |
| Provider schema / fallback / aliases | Closed keys include `system`/`tillageSystem`, `operation`, `fieldId`/`field_id` | source-verified |
| Dispatcher validation | Unknown system rejected by `isTillageSystem`; tillage conflict checked in `createOperationWorkOrder` | source-verified |
| Handler | `set_tillage_system` writes `field.tillageSystem`; work-order handler books `till` with machine physics | source-verified |
| Engine mutation | `runScheduler` applies `tillagePolicySettlement` and `tillagePolicyFor(...).fuelMultiplier`; `applyFieldOperationCompletion` reduces compaction and updates residue/erosion | source-verified |
| Scheduler / Night caller | `runScheduler` and Night field-weather pass apply the policy once | source-verified |
| Persisted state / invariants | `field.tillageSystem`, `residueKgHa`, `compaction` persist | source-verified |
| Observation / alert | `get_field_status` publishes tillage system; conflicts return `TILLAGE_SYSTEM_CONFLICT` with reason | source-verified |
| Ledger / NAV / scoring | Fuel/wear posts once; residue/compaction affect yield/quality downstream | source-verified |

## Positive path

A conventional till order on a compatible field relaxes compaction, incorporates residue and charges fuel/wear according to the policy.

## Negative / guard path

No-till forbids the till operation with `TILLAGE_SYSTEM_CONFLICT`; `set_tillage_system` to an unknown system is rejected. Wet-pass smearing from `compactionUplift` remains unreachable (H-59-2).

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#set_tillage_system
- src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder
- src/farmbench/engine/tillage-policy.ts#tillageConflictReason
- src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES#tillagePolicyFor#tillagePolicySettlement#TILLAGE_COMPACTION_RELIEF_PER_TICK
- src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion
- src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement
- src/farmbench/engine/scheduler/index.ts#runScheduler

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **H-59-2 (High)** — wet-pass compaction uplift is unreachable; detailed in stage 5.
