# Stage 5 — Payroll

Question: does `settleWorkerPay` consume reviewed delegation outputs, not unreviewed ones?

## What works

- **source-verified** `labor.ts#settleWorkerPay(worker, failedCriticalPayCents?)` (:391-433)
  zeroes `payAccruedCents`, records `lastSettledPayCents`, accumulates `withheldPayCents`, and
  emits a `CRITICAL_TASK_REVIEW_FAILED` notice with `enablingTool: 'verify_task'` when it
  withholds.
- **source-verified** the Night caller passes `failedReviewWithholdingCents(delegationNight, worker)`
  (labor-system.ts:955-966), which sums hours of `failed` tasks whose `reviewState` is not
  `reviewed_ok` (labor.ts:469-487) - i.e. exactly the unreviewed failures delegation just stamped.
- **source-verified** `reviewFailedState` is built from the tasks that became `failed` this
  Night (`justFailedTaskIds`), so only fresh failures are priced.
- **source-verified** settlement runs only at Night (`if (!isNight) return next`, labor-system.ts:952).
- **source-verified** `assertWithholdingReconciled` ties `withheldPayCents` to an unreviewed failed critical task (labor.ts:441-460).

## Gaps

- Withheld pay is never automatically released: a later `reviewed_ok` leaves `withheldPayCents` on the worker, so the money is withheld permanently unless a separate tool path pays it back (verify_task "releases the review hold" per the notice, but the release is not in this settlement function).

## Fix

- Add a release step at Night: when no failed-unreviewed task remains for a worker, pay out `withheldPayCents` and zero it (with a ledger entry and notice).
