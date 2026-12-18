# Stage 3 — Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence (file:symbol / line) | Class |
|---|---|---|
| Dispatcher choke point, validation, idempotency, normalization | `invokeTool` / `invokeToolCore` / `validateToolArgs` / `normalizeToolArgKeys` — `runner/dispatcher.ts`, `runner/tool-validation.ts`, `registry-types.ts` (`lat.md/tools.md:17-23`) | source-verified (docs + code) |
| Hire handler is real and mutates state | `hire_worker.invoke` → `hireWorker` + `postLedgerEntry` + `upsertWorkerSeam` — `labor.ts:321-754` | source-verified |
| Work-order binding gate is shared | `activateOperationWorkOrder` computes `machineCapabilityVerdict` and calls `activateWorkOrder` with verdict option — `registry-work-order-activation.ts:23-25` (`lat.md/scheduler.md:21-25`); engine `operatorQualifiedForOperation` at `scheduler/index.ts:275-389` | source-verified |
| Bind/reject rolls back hours | rejection returns unchanged `state`; binding reserves only `HOURS_PER_ORDER_PHASE_TICK = 2` against the daily seam — `registry-work-order-activation.ts:349-364`; `recordOperatorHoursWorked` only on progress — `scheduler/index.ts:1560-1577` | source-verified |
| Delegation routes operator work under review | `delegateWorkOrder` calls `isQualified = operatorQualifiedForOperation` (`tools/registry/delegation.ts:297`); `verifyTask` (`delegation.ts:266-...`) | source-verified |
| Foreman cannot review spray/harvest | `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']`, shared by `foremanCanAssignOrder` — `delegation.ts:678-687`; scheduler blocks foreman binding via `operatorQualifiedForOperation:303-305`; `assign_task` owner-only for non-allowlisted chores — `labor.ts:1201-1207` | source-verified |
| Scheduler / Night systems run in canonical order | `CANONICAL_SYSTEM_ORDER` includes scheduler and labor — `engine/tick.ts`; `createSchedulerSystem` named `scheduler`, `createLaborSystem` named `labor` — `systems.ts` | source-verified |
| No-show pauses work with reassignment path | `rollTaskAttendance(noShowProbFor(...)) === 'no_show'` → `pauseWorkOrder('operator_no_show')` + notice naming `delegate_work_order` — `scheduler/index.ts:905-937` | source-verified |
| **Defect — hire+specialty commits on rejection** | `manage_workforce` case `hire`: on `setWorkerSpecialty` failure returns `{ state: assigned.state, code }`, where `assigned.state` is the already-hired, already-charged state — `tools/registry/workforce.ts:67-90` | source-verified |
| **Caveat — spray activation vs scheduler** | explicit `spray_hand` specialty demanded at activation (`registry-work-order-activation.ts:438-456`) though cert pair suffices in `operatorQualifiedForOperation` (`scheduler/index.ts:331-336`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `hire_worker`, `manage_workforce` (`hire`/`certify`/`specialty`), `activate_work_order`, `delegate_work_order`, `verify_task`, `assign_task`, `resume_work_order`.
- **Registration / availability:** all in `labor`/`operations` domains; delegation tools appear after a hire; activation is a scheduler-domain verb (`tools/registry/scheduler.ts`).
- **Handler:** hire, exam, specialty, activation, delegation, review handlers all call engine functions that return a replacement `FarmState`; dispatcher commits after validation/idempotency.
- **Engine mutation:** `createWorkOrder`/`activateWorkOrder`/`advanceWorkOrder` (`scheduler/work-orders.ts`); `recordOperatorHoursWorked` accumulates the day seam; `settleWorkerPay` and `postLedgerEntry` handle money.
- **Scheduler / Night caller:** `runScheduler` dispatches queued orders and posts fuel/wear; `createLaborSystem` nightly pass settles wages, rolls injury/illness/quit and runs `runNightDomainPasses` (private helper — see OPE-F7).
- **Persisted state / invariants:** bound operator must be employed (`invariants.ts:944-951`); `assertStateInvariants(next)` after scheduler progress (`scheduler/index.ts:1578`).
- **Observation / alert:** `WORK_ORDER_PAUSED`, `WORK_ORDER_REASSIGNED`, `TASK_NO_SHOW`, `CRITICAL_TASK_REVIEW_FAILED` notices with enabling tools.
- **Ledger / NAV settlement:** no handler path mints cash; hire/exam/training debit expense and credit cash; payroll posts once (stage 6).
- **Exact source symbols:** `invokeToolCore`, `validateToolArgs`, `normalizeToolArgKeys`, `activateOperationWorkOrder`, `machineCapabilityVerdict`, `operatorQualifiedForOperation`, `delegateWorkOrder`, `verifyTask`, `runScheduler`, `createLaborSystem`, `recordOperatorHoursWorked`.
- **Evidence class:** source-verified; dispatcher success paths not runtime-probed.

## Assessment

**Partial.** The operational loop executes in source: hire → certify/specialty → bind/dispatch → fatigue/pay → review. Rejected bindings return unchanged state and reserve no hours. Two execution-path defects keep this from full: OPE-F2 (High — hire+specialty rejection commits a charge and a worker) and OPE-F1 (High — spray activation gate disagrees with the scheduler/observation qualification). No fixed-seed dispatcher success was re-probed; this assessment is source-derived only.
