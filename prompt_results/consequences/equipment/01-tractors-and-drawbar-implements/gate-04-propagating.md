# Gate 4 — Propagating (tractors/tillage)

A tractor or implement failure reaches its paired unit, queued operations, fields, crops, workers, fuel stock and shared capacity through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | One `till` order binds power unit + implement + field + operator together | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` |
| Registration/availability predicate | `operatorQualifiedForOperation` gates T3/high-draft work on qualification; unqualified binding refuses or reprices | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` |
| Handler | Breakdown of either unit pauses the same order; both units are gated (`outOfService`/`readyTick`) against rebinding | `src/farmbench/engine/machinery.ts#rollBreakdown`, `#machineGrounded` |
| Engine mutation | `machinePhysicsForOrder` folds attachment condition into the work rate; tillage writes field soil state both units share | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`, `#applyFieldOperationCompletion` |
| Scheduler/Night caller | Paused orders hold crew/machine slots; `autoResumeDecision` decides resume vs carry-over, so capacity loss cascades to queued work | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Shared seams: `compaction`/`deepCompaction`/`residueKgHa`/`seedbedQuality` on fields; fuel stock; repair debt; missed-window liabilities | `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor`, `#tillagePolicySettlement` |
| Observation/alert | Breakdown alert names the failed unit, the gated partner, downtime and the recovery tool | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Recovery action | Repair-with-parts vs dealer repair vs contractor hire vs replacement: each consumes cash, parts, bays, labour or lead time (7-21 days by tier) | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob` |
| Buyer/disposal gate | Forced sale of a damaged unit still prices live condition via `machineSaleQuoteCents`; no clean-unit relabel escapes paired-unit history | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Lost field output flows through planting/establishment and yield factors into crop revenue and NAV | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` |

MISSING — contamination spread (bad fuel grade, dirty hydraulic residue, contaminated
soil to stored lots/workers/water/neighbors) has no persisted identity to propagate
(gap F-T2); fire/spill spread likewise absent (F-T1/F-T3).

Verdict: **Fully functional** (for all implemented coupling; contamination/fire/spill spread charged as gaps)

Evidence class: source-verified
