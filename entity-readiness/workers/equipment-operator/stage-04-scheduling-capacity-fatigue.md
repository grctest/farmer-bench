# Stage 4 — Scheduling, capacity and fatigue

**Stage verdict: Partially functional.** Capacity, slot accounting, dispatch gating and the fatigue cutoff are real. However, fatigue does not reset nightly, hours are counted per phase per bound order rather than per day, and the 1.5× overtime multiplier is effectively unreachable under default shiftHours.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| `capacityResourcesForState` includes operator hours/slots | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:80-110` (`crew = 1 + employed`) | source-verified | Reachable pass |
| `updateWorkerDay` accrues fatigue `(hours−8)×5`, overtime 1.5× | `src/farmbench/engine/labor.ts#updateWorkerDay:82-102`; `labor-system.ts:736-740` | source-verified | Effective partial (EO-05) |
| Fatigue ≥90 withholds availability and pauses bound work | `labor.ts#workerAvailable:191-198`; `scheduler/index.ts:481-512` | source-verified | Executed pass |
| Hours capped at `shiftHours × 1.5`; overtime pays 1.5× and settles once | `labor.ts#workerAvailable:196`; `labor-system.ts#settleWorkerPay` caller at `:865-869` | source-verified | Cap inert in practice (EO-05) |
| Nightly fatigue reset through `runNightDomainPasses` | `labor-system.ts#runNightDomainPasses:582-614`, worker loop `:734-740` | source-verified | **Absent** (EO-05) |
| Injured hand has 0 hours and cannot be booked | `labor-system.ts:735`; `registry-work-order-activation.ts:206-215` | source-verified | Effective pass |
| Exhausted operator's queued work has actionable reassignment | `registry/delegation.ts:287-289` (`enablingTool: rest_until_fit`); `observe-views.ts:2093-2108` | source-verified | **Dead path** (EO-04) |

## Full end-to-end trace

**Public tool / action + exact schema.** `get_action_capacity` (read-only capacity view), `activate_work_order`, `delegate_work_order`, `assign_task`, `get_work_orders` and `get_observation` all expose scheduling/capacity state. Generated schemas carry `machine_id`, `operator_id`, `work_order_id`, `workerId`, `hours`, `dry_run` via `input-schema-fallbacks.json` / `COMMON_TOOL_ARG_KEYS`.

**Registration / availability predicate.** `schedulerToolEntries` (`tools/registry/scheduler.ts`) and `delegationToolEntries` (`tools/registry/delegation.ts`) are each spread once into `TOOL_REGISTRY` (`registry.ts:133,174`). `delegate_work_order` requires an employed worker (`delegation.ts:250-252`).

**Handler.** Scheduler has no single mutation handler; `runScheduler` (`scheduler/index.ts:369`) is the deterministic pass. `createLaborSystem.run` (`labor-system.ts:628-1093`) performs the per-phase worker advance, injury roll, quit roll and nightly wage settlement.

**Engine mutation.** `hoursByOperator` adds **2 hours per active/paused order per phase tick** (`labor-system.ts:634-648`); `updateWorkerDay` called with those hours (`labor-system.ts:736-740`) accrues fatigue only above 8h in a single tick and accrues pay at 1× regular / 1.5× overtime; night passes `hoursWorked = 0` so no reset occurs except `timeOffDays` (−12 fatigue at `labor-system.ts:713-725`). `settleWorkerPay` zeroes `payAccruedCents` and moves the amount to `wagesPayableCents` (`labor-system.ts:861-869`).

**Scheduler / Night caller.** `runTick` orders `scheduler` before `labor` (`tick.ts#CANONICAL_SYSTEM_ORDER:26-43`); `createSchedulerSystem` is the scheduler TickSystem; `createLaborSystem` is the labor TickSystem. `runNightDomainPasses` (`labor-system.ts:582-614`) runs reliability, performance, incidents, duties, work windows and compliance at Night; `runTick` checks invariants after all systems (`tick.ts:102-104`).

**Persisted state + invariants.** `WorkerState.fatigue`, `.payAccruedCents`, `.injury`, `.timeOffDays`, `.morale`; `WorkOrderState.status/pausedReason/priority/dueDay`; invariants check ledger balance and unique bound operators (`invariants.ts:789-844`). No invariant checks fatigue bounds or hour caps (EO-11).

**Observation / alert.** `readiness.crew[].fatigue`, `.qualifiedOperations`; `workOrders[].operatorQualified`, `.operatorFatigue`, `.pausedReason`; alerts for `paused_operator` with reason `operator_exhausted` carry **no** enabling tool (`observe-views.ts:2063-2108`) — EO-04.

**Ledger / NAV settlement.** Overtime pay is accrued into pay and settled once nightly into `wagesPayableCents` (`labor.ts#settleWorkerPay:125-167`; `labor-system.ts:865-869`); cash is debited only by `pay_payroll` (`labor-payroll.ts:24-170`). Unpaid wages are excluded from NAV obligations (EO-02).

**Exact source symbols.** `labor.ts#updateWorkerDay:82`, `#workerAvailable:191`, `#settleWorkerPay:125`; `labor-system.ts#createLaborSystem:623`, `#runNightDomainPasses:583`, worker loop `:708-886`; `capacity.ts#capacityResourcesForState:80`, `#phaseCapacity:124`; `scheduler/index.ts#runScheduler:369`, `#availableOperatorIds:1167`; `tick.ts#runTick:80`.

**Evidence class:** source-verified; no runtime probe.

## Findings raised

EO-04 (Medium), EO-05 (Medium), EO-02 (High, settlement). See `findings-and-fixes.md`.
