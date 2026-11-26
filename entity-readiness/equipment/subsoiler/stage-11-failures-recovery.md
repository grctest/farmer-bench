# Stage 11 — Failure modes and recovery

Verdict: **Fully functional for rejection specificity and non-destructiveness; partially functional for enabling-tool disclosure on machinery notices.** Retry/resume rebinds resources without double-charging or double-ripping.

## Evidence matrix

| Failure | Rejection code / path | Exact source symbol | Class |
|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` + hp reason | `machinery.ts#checkMachineConfigure:483-497`; `registry-work-order-activation.ts:852-868` | source-verified (but bypassable, SUB-03/04) |
| No-till / policy refusal | `TILLAGE_SYSTEM_CONFLICT` | `registry-work-orders.ts:203-213`; `tillage-policy.ts#tillageSystemForbids:98` | source-verified |
| Wet / frozen field | pause `weather`, reason `field not trafficable`; forced work priced | `scheduler/index.ts:549-562`; `machinery.ts#weatherWearMultiplier:95` | source-verified |
| Missing operator | `NO_OPERATOR` / `VALIDATION_ERROR` | `registry-work-order-activation.ts:98-103`; `registry-work-orders.ts:1485-1502` | source-verified |
| Grounded / broken subsoiler | `MACHINE_OUT_OF_SERVICE` / `MACHINE_NOT_DELIVERED` | `machine-capability.ts:74-103`; `registry-work-order-activation.ts:113-140` | source-verified |
| Failed cold start | risk stamped; no hard failure for unfueled implement | `machinery.ts#coldStartFailureRisk:998`; `machinery-system.ts:182-185` | source-verified (SUB-09) |
| Rejected repair | early return before any `applyEffects` | `machinery-repair.ts:45-199` | source-verified |
| Uneconomic fuel bill | fuel posted only for progressed hours; no order progress when paused | `scheduler/index.ts:1566-1585`; `workOrderFuelBurnL:434` | source-verified |
| Failed auction | `not_sold`, `NEEDS_RELIST`, 7,500¢ relist | `machinery-auction.ts:199-221, 138-147, 381-422` | source-verified |
| Rejected order side effects | soil/cash mutations occur only in completion/post paths for progressed orders | `scheduler/index.ts:1548-1629` | source-verified |

## Full trace

- **Public tool/action + schema.** `activate_work_order`, `resume_work_order`, `repair_machine`, `relist_machine_auction`, `get_work_order_resume`, `get_observation`.
- **Registration/availability predicate.** Single registrations in `schedulerToolEntries`/`machineryToolEntries`/`auctionToolEntries`; phase M/A/E; read-only `get_work_order_resume` callable in reflection.
- **Handler.** All rejections return the unchanged `state` with a specific code before mutating; `maybeActivateCropWorkOrder` annotates `enablingTool: 'activate_work_order'` for proposed orders; scheduler pause/resume conditions from `carry-over.ts#setResumeConditions`.
- **Engine mutation.** On successful retry, `reserveWorkOrder` + `activateWorkOrder` rebind free qualified resources; costs post once per progressed hours; completion guarded against double-zone commits (`scheduler/index.ts:1611-1622`).
- **Scheduler/Night caller.** `runScheduler` auto-dispatch and `applyResumeDecisionPlan` (`scheduler/index.ts:1262-1284`) handle night resume/cancel.
- **Persisted state + invariants.** Work-order `status`, `pausedReason`, `resumeConditions`; invariants require bound machine/operator and unique ids.
- **Observation/alert.** `buildObservation` names `repair_machine`/`activate_work_order` for `paused_operator` reason `machine breakdown`; `noticeEnablingTool` map covers `MACHINE_BREAKDOWN`, `DUE_SERVICE`, `OVERDUE_ORDER`, `CROP_SETTLEMENT_FAILED` (`observe-alerts.ts:1495-1515`), but not `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE`, `MACHINE_LAID_UP`, `REPAIR_COMPLETED` (SUB-14).
- **Ledger/NAV settlement.** No cash/soil on rejection; accepted retry posts exactly once; auction relist fee posts once.

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Recovery tools present. |
| Reachable | Pass | Recovery paths clear for correct agent. |
| Executed | Pass | Non-destructive rejections verified in source. |
| Effective | Pass | Rebind works; no double-rip. |
| Observable+recoverable | Partial | Some machinery notices lack enabling tool (SUB-14). |
| Settled+durable | Pass | Rejection leaves ledger untouched. |
| Repeatable+economical | Pass | Retry does not double-charge. |

## Findings

SUB-14 (Medium), plus SUB-03/SUB-04 affecting the underpowered-tractor retry path. See `findings-and-fixes.md`.
