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

## F16-2 - Performance pass runs after payroll settlement

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts:931` (settle) vs `1135` -> `497` (performance).
- **Live-caller chain:** `createLaborSystem` -> `settleWorkerPay`; later `runNightDomainPasses` -> `advanceWorkerPerformanceNight`.
- **Why:** Tonight's task outcomes update performance only after tonight's pay is settled, so retention/satisfaction decisions that read performance lag by a Night. The documented "fixed position after delegation" is satisfied relative to delegation but not relative to payroll.
- **Exact fix:** Call `advanceWorkerPerformanceNight` immediately after `delegationNight` and before the `workers.map` settlement (or document the intentional one-night lag).
- **Positive regression:** A failed task lowers performance before the same Night's satisfaction/retention computation.
- **Negative regression:** No-task Nights remain byte-identical.

## F16-3 - Owner-only Night branch skips delegation

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts:591-609`, `487-495`.
- **Live-caller chain:** `createLaborSystem` with `state.labour === undefined` -> `runNightDomainPasses(alone, clock, seed, isNight, ...)`.
- **Why:** At Night `isNight` is passed as `delegationAdvanced: true`, but `advanceDelegationNight` was never called in that branch. So owner-only farms skip the delegation/standing-duty Night pass. Impact is bounded because delegation tools normally require an employed worker, but the flag is clearly inverted.
- **Exact fix:** Pass `false` (or call `advanceDelegationNight` first) on the Night owner-only path.
- **Positive regression:** Owner-only Night runs advance delegation exactly once.
- **Negative regression:** Hired-labour runs do not double-advance.

## F16-4 - Night-pass order is positional only, with no runtime assertion

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/systems.ts:163-231`; `src/farmbench/engine/finance-system.ts:142-208`; `src/farmbench/engine/labor-system.ts:487-525`.
- **Live-caller chain:** `createStandardSystems` returns an ordered array consumed by the tick loop.
- **Why:** `createFinanceSystem` has no check that labour settled first, and `runNightDomainPasses` has no check on sub-pass order. A caller composing systems in a different order would settle finance against stale payroll with no engine error; only the canonical hash/golden test would notice.
- **Exact fix:** Export one ordered pipeline constant (or assert a `nightPassesCompleted` marker in state) so a wrong order fails loudly.
- **Positive regression:** Reordering the array throws or fails a dedicated ordering test.
- **Negative regression:** The shipped order is unchanged.

## F16-5 - The Night-pass order is not exposed to the agent

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts:487-525`; `src/farmbench/engine/finance-system.ts:171-205`; `src/farmbench/tools/registry/delegation.ts:330`.
- **Live-caller chain:** `get_delegation_status` / `get_task_queue` read task state but not pass order.
- **Why:** The agent can see review state and payroll inputs but cannot see the fixed order that determines why payroll or scoring changed, so it cannot diagnose ordering effects from the tool surface.
- **Exact fix:** Add the canonical pass order (names only) to `get_delegation_status` or the Evening summary.
- **Positive regression:** The status output lists the order.
- **Negative regression:** No state changes.
