# Stage 5 — Payroll

Question: does `settleWorkerPay` consume reviewed delegation outputs, not unreviewed ones?

## Source-verified chain

`src/farmbench/engine/labor.ts#settleWorkerPay:169-211` withholds accrued wages when the worker seam has `reviewState === 'failed' | 'reviewed_bad'` or when a caller supplies `failedCriticalPayCents`; the withheld amount is escrowed as `withheldPayCents` and a `CRITICAL_TASK_REVIEW_FAILED` notice with `enablingTool: 'verify_task'` is returned. `verifyTask` is the sole writer of the worker review flag (`src/farmbench/engine/delegation.ts`, `lat.md/machinery-labor.md# Labor`).

`src/farmbench/engine/labor.ts#failedReviewWithholdingCents:249-267` prices failed tasks for a worker as `hours × hourlyWageCents` for tasks with `status === 'failed'` and `reviewState !== 'reviewed_ok'`. The live caller (`labor-system.ts:1048-1055`) passes that value only when it is positive.

## What works / what is broken

Withholding is real and tied to failed critical work (`source-verified`). But `labor-system.ts:793-808` computes `justFailedTaskIds` by comparing the task status **before and after** `advanceDelegationNight`, then passes a `reviewFailedState` containing only those just-failed tasks to `failedReviewWithholdingCents`. On the next Night the same task is already `failed`, so it is no longer "just failed" and `settleWorkerPay` pays the accrued wages. This is **F1**: the escrow lasts one Night rather than until review.

Also, `settleWorkerPay` strips `reviewState` and `failedCriticalPayCents` from the returned worker (`:182-188`), so the release/withhold authority lives in task records plus `withheldPayCents`, not in the worker seam — consistent with `assertWithholdingReconciled` (`:221-244`) but one more seam an agent must inspect.

## Fix

Stamp `reviewState: 'unreviewed_failed'` on critical failures in `advanceDelegationNight` and make `failedReviewWithholdingCents` read all such tasks (not a one-Night set), while `verifyTask` clears the stamp and releases the escrow. Keep `assertWithholdingReconciled` as the invariant.
