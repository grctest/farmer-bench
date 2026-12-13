# Stage 5 - Payroll

`src/farmbench/engine/labor.ts#settleWorkerPay` (`labor.ts:364-406`).

## Does it consume reviewed delegation outputs?

- Caller: the Night workers loop in `labor-system.ts:976-1000`, immediately after `advanceDelegationNight` (`:664`).
- `failedReviewWithholdingCents(reviewFailedState, next)` (`labor.ts:444-460`) prices the pay of tasks that are `failed` with `reviewState !== 'reviewed_ok'`, where `reviewFailedState` is the delegation result filtered to tasks that **just** transitioned to failed (`labor-system.ts:666-681`).
- `settleWorkerPay` withholds `min(accrued, requested)`, clears `payAccruedCents`, records `lastSettledPayCents` and accumulates `withheldPayCents` (`labor.ts:368-405`), returning a `CRITICAL_TASK_REVIEW_FAILED` notice with `enablingTool: 'verify_task'` (`:395-404`).
- Release: an owner review with outcome ok on a reopened failed ticket adds the withheld amount back to `wagesPayableCents` (`delegation.ts:360-405`) and `assertWithholdingReconciled` guards the escrow (`labor.ts:416-441`).

## Once per night?

Yes: the loop runs once per employed worker inside the Night branch (`isNight`, `labor-system.ts:973-983`), and `settleWorkerPay` zeroes `payAccruedCents`, so a second call in the same night would withhold nothing more.

## What works

Pay is computed from reviewed state, not raw unreviewed work; the escrow is reconciled and releasable.

## What is missing

- The withheld pay is not an explicit "block" of the payroll run (F4): the agent can still pay the remaining `wagesPayable`, and the withheld amount sits on the worker seam until review.
