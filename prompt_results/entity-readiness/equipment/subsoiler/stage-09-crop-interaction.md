# Stage 9 — Interaction with the crop enterprise it serves

Verdict: **Partially functional.** A `till` order reaches persisted `field.compaction`, which reaches harvest quality grading and NAV soil adjustment; there is no drainage or rooting-depth consequence and no depth-dependent relief, so a worn/shallow pass cannot be distinguished from a fresh/deep one.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Till completion writes `compaction`, residue, organic matter, weed seedbank, P-stratification, last-tillage stamp | `engine/crop-operations.ts#applyFieldOperationCompletion:1091-1180` | source-verified |
| Completion invoked by scheduler on completed orders | `scheduler/index.ts:1611-1629` | source-verified |
| Compaction reaches harvest quality grading | `crop-completion.ts#harvest:921-945` via `soilGradingQualityFactor` (`soil-grading.ts:319-337`) | source-verified |
| Compaction reaches NAV soil adjustment and scoring machinery bucket | `scoring.ts:347`, `#computeNav:461` | source-verified |
| No rooting-depth field; `FieldState` has only `compaction?: number` and `drainage?: FieldDrainage` | `state/field-state.ts:43,61` | source-verified (SUB-11) |
| Worn subsoiler reduces productive hours via `machineWorkRateFactor`, but relief is not scaled by machine condition | `scheduler/index.ts:598-602`; `crop-operations.ts:1104` | source-verified |
| No-till field refuses order at creation | `tools/registry-work-orders.ts:203-213`; `tillage-policy.ts#tillageSystemForbids:98`, `#FORBIDDEN_OPERATIONS:81` | source-verified |

## Full trace

- **Public tool/action + schema.** `start_work_order(operation=till, fieldId, …, trafficOverride)`, `activate_work_order(machineId, operatorId, attachmentId)`, `set_tillage_system` (`tools/registry/field-work.ts:1125`), `get_field_status`.
- **Registration/availability predicate.** `set_tillage_system` in `fieldWorkToolEntries`; work-order tools in `schedulerToolEntries`; single registrations; phase M/A/E.
- **Handler.** `createOperationWorkOrder` enforces `TILLAGE_SYSTEM_CONFLICT`; scheduler binds tractor+operator (+optional attachment) and progresses; `applyFieldOperationCompletion` applies the till physics.
- **Engine mutation.** `compacted = min(1, wetBase*0.7*policy.compactionFactor + compactionUplift(...))`; `residueKgHa *= residueRetention`; `ph` nudge toward 6.8 when lime pending incorporation; `lastTillageYearIndex/Day`.
- **Scheduler/Night caller.** `runScheduler` → `recordCompletedWorkOrder` → `applyFieldOperationCompletion`; agronomy night pass also eases compaction gradually by tillage policy (`agronomy.ts:896-905`).
- **Persisted state + invariants.** `FieldState.compaction`, `soil`, `residueKgHa`, `lastTillage*`; `FieldDrainage` unaffected; invariants bound compaction `[0,1]`.
- **Observation/alert.** `buildFieldObservation` publishes `compaction`, `tillageSystem`, `soilWaterMm`; field status shows compaction to the agent before/after.
- **Ledger/NAV settlement.** High fuel cost posted via `postWorkOrderCosts`; benefit harvested via `soilGradingQualityFactor` at harvest and soil-quality NAV adjustment; no drainage/rooting NAV bucket.

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Work-order and policy tools exposed. |
| Reachable | Pass | No-till refusal is specific. |
| Executed | Pass | Completion runs through scheduler. |
| Effective | Partial | Compaction moves; drainage/rooting do not (SUB-11). |
| Observable+recoverable | Pass | Field compaction/tillage system visible. |
| Settled+durable | Pass | Compaction persists across ticks/years. |
| Repeatable+economical | Partial | Worn/deep distinction absent (SUB-02). |

## Findings

SUB-02 (High), SUB-11 (Medium). See `findings-and-fixes.md`.
