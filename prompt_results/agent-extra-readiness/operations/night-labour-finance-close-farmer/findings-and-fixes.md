# Findings and fixes - night-labour-finance-close farmer

Counts: **Critical 0, High 0, Medium 1, Low 4.**

All source-verified. Runtime was not re-probed.

## F16-1 - Critical-review pay withholding lasts only the failure Night

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts:623-638`, `927-951`; `src/farmbench/engine/labor.ts#settleWorkerPay` (`351-393`), `#failedReviewWithholdingCents` (`431-449`).
- **Live-caller chain:** Night labour pass -> `advanceDelegationNight` -> `justFailedTaskIds` -> `reviewFailedState` -> `failedReviewWithholdingCents` -> `settleWorkerPay`.
- **Why:** The withholding authority is built only from tasks whose status changed to failed this Night. `settleWorkerPay` then clears the worker's `reviewState`. On the next Night the failed task is no longer "just failed", so new accrued wages are released in full even though the critical task is still unreviewed. The hold is a one-night event, not a durable fail-closed state.
- **Exact fix:** Build the withholding set from all tasks that are `status === 'failed' && reviewState !== 'reviewed_ok'` (not just tonight's), and keep the worker review flag until `verify_task` resolves it.
- **Positive regression:** A worker with an unreviewed failed critical task has each subsequent Night's wage withheld until review.
- **Negative regression:** A reviewed-ok task releases the hold and pays the escrow.
- **Re-verified:** `src/farmbench/engine/labor-system.ts:623-638` still filters the withholding authority to tasks that transitioned to failed this Night, and `src/farmbench/engine/labor.ts#settleWorkerPay` (351-393) still clears `reviewState` (source-verified).
- **Fix assessment:** Needs improvement. Reusing the same task-derived amount every Night would withhold the same task's price repeatedly against new accruals (`settleWorkerPay` clamps to that Night's `payAccruedCents`, but `withheldPayCents` accumulates). Track a per-task escrow (task id -> withheld cents) and withhold only the unescrowed remainder. Keeping `reviewState` set would also make the fallback withhold the worker's entire accrued pay each Night, not just the task amount.

## F16-2 - Performance pass runs after payroll settlement

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts:931` (settle) vs `1135` -> `497` (performance).
- **Live-caller chain:** `createLaborSystem` -> `settleWorkerPay`; later `runNightDomainPasses` -> `advanceWorkerPerformanceNight`.
- **Why:** Tonight's task outcomes update performance only after tonight's pay is settled, so retention/satisfaction decisions that read performance lag by a Night. The documented "fixed position after delegation" is satisfied relative to delegation but not relative to payroll.
- **Exact fix:** Call `advanceWorkerPerformanceNight` immediately after `delegationNight` and before the `workers.map` settlement (or document the intentional one-night lag).
- **Positive regression:** A failed task lowers performance before the same Night's satisfaction/retention computation.
- **Negative regression:** No-task Nights remain byte-identical.
- **Re-verified:** settlement at `src/farmbench/engine/labor-system.ts:931-934` still precedes `advanceWorkerPerformanceNight` via `runNightDomainPasses` at `1135` -> `497` (source-verified).
- **Fix assessment:** Valid as written; moving the pass changes satisfaction/retention inputs for the same Night, so it needs a golden-hash review. The documented-lag alternative is the lower-risk fix.

## F16-3 - Owner-only Night branch skips delegation

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts:591-609`, `487-495`.
- **Live-caller chain:** `createLaborSystem` with `state.labour === undefined` -> `runNightDomainPasses(alone, clock, seed, isNight, ...)`.
- **Why:** At Night `isNight` is passed as `delegationAdvanced: true`, but `advanceDelegationNight` was never called in that branch. So owner-only farms skip the delegation/standing-duty Night pass. Impact is bounded because delegation tools normally require an employed worker, but the flag is clearly inverted.
- **Exact fix:** Pass `false` (or call `advanceDelegationNight` first) on the Night owner-only path.
- **Positive regression:** Owner-only Night runs advance delegation exactly once.
- **Negative regression:** Hired-labour runs do not double-advance.
- **Re-verified:** `src/farmbench/engine/labor-system.ts:591-609` still passes `isNight` as `delegationAdvanced` into `runNightDomainPasses` at Night (source-verified).
- **Correction:** `advanceDelegationNight` is not "never" called in that branch - it runs on every non-Night tick (`607-609`); the defect is that the Night path skips it while non-Night paths run it. Severity Low stands.
- **Fix assessment:** Valid.

## F16-4 - Night-pass order is positional only, with no runtime assertion

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/systems.ts:163-231`; `src/farmbench/engine/finance-system.ts:142-208`; `src/farmbench/engine/labor-system.ts:487-525`.
- **Live-caller chain:** `createStandardSystems` returns an ordered array consumed by the tick loop.
- **Why:** `createFinanceSystem` has no check that labour settled first, and `runNightDomainPasses` has no check on sub-pass order. A caller composing systems in a different order would settle finance against stale payroll with no engine error; only the canonical hash/golden test would notice.
- **Exact fix:** Export one ordered pipeline constant (or assert a `nightPassesCompleted` marker in state) so a wrong order fails loudly.
- **Positive regression:** Reordering the array throws or fails a dedicated ordering test.
- **Negative regression:** The shipped order is unchanged.
- **Re-verified:** `src/farmbench/engine/systems.ts:163-231` still composes the array positionally, and `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:142-208`) still has no labour-order assertion (source-verified).
- **Fix assessment:** Valid as written.

## F16-5 - The Night-pass order is not exposed to the agent

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts:487-525`; `src/farmbench/engine/finance-system.ts:171-205`; `src/farmbench/tools/registry/delegation.ts:330`.
- **Live-caller chain:** `get_delegation_status` / `get_task_queue` read task state but not pass order.
- **Why:** The agent can see review state and payroll inputs but cannot see the fixed order that determines why payroll or scoring changed, so it cannot diagnose ordering effects from the tool surface.
- **Exact fix:** Add the canonical pass order (names only) to `get_delegation_status` or the Evening summary.
- **Positive regression:** The status output lists the order.
- **Negative regression:** No state changes.
- **Re-verified:** `src/farmbench/tools/registry/delegation.ts:327-349` (`get_delegation_status`) still reads delegation/task state only, not the pass order (source-verified).
- **Fix assessment:** Valid as written.

## New findings (enhancement pass)

## NEW-01 - The review-backlog alert drops a task once it fails, so an outstanding review becomes invisible (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views.ts:2932-2937` (`criticalUnreviewed`), `3342-3353` (review backlog alert).
- **Live-caller chain:** `buildObservation` -> `buildAlertDeadlineSections` -> `criticalUnreviewed` -> `reviewBacklogAlert`.
- **Why:** The alert only counts tasks with `status === 'accepted' && reviewState === undefined`. Once Night marks an overdue critical task `failed`, it leaves the alert even though it is still unreviewed and still holds escrowed wages; after the failure-Night notice, nothing in the observation reminds the agent on later days.
- **Exact fix:** Prefer a separate durable `crew:review_failed_backlog` alert naming `verify_task`; if `criticalUnreviewed` is widened instead, note it also feeds the observation count/taskIds at `src/farmbench/engine/observe.ts:3481-3486` and `observe-views.ts:3122`.
- **Positive regression scenario:** A failed unreviewed critical task keeps producing a review alert on every following day until `verify_task`.
- **Negative regression scenario:** Reviewed-ok tasks and non-critical tasks never appear in the backlog alert.

## Enhancement pass summary

- F16-1: Confirmed (fix improved: bound the escrow per task).
- F16-2: Confirmed.
- F16-3: Confirmed (detail corrected: delegation runs on non-Night ticks).
- F16-4: Confirmed.
- F16-5: Confirmed.
- NEW-01: New Low - failed unreviewed tasks vanish from the review backlog alert.
- Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new.
