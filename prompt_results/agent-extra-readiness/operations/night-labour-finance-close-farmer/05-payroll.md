# Stage 5 — Payroll

**Question:** does `settleWorkerPay` consume reviewed delegation outputs, not unreviewed ones?

## What works (source-verified)

- **Single live caller.** `src/farmbench/engine/labor.ts#settleWorkerPay(worker, failedCriticalPayCents?)`
  (`:399-441`) is called only from `src/farmbench/engine/labor-system.ts:963`, inside the per-worker
  Night branch (`if (!isNight) return next` at `:956-958`).
- **Reviewed-derived input.** The caller passes `failedReviewWithholdingCents(reviewFailedState, next)`
  (`:959-962`); `reviewFailedState` is built from `justFailedTaskIds` (`:651-666`), the tasks that
  became `failed` this Night in `advanceDelegationNight`. The price helper
  (`labor.ts#failedReviewWithholdingCents`, `:477-495`) sums `hours × hourlyWageCents` for that
  worker's `failed` tasks whose `reviewState !== 'reviewed_ok'`. So reviewed-OK work is excluded and
  unreviewed failed work is withheld.
- **Settlement is real and once.** `settleWorkerPay` zeroes `payAccruedCents`, records
  `lastSettledPayCents = accrued − withheld`, accumulates `withheldPayCents` (`:420-427`), and emits
  `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'` (`:430-439`). The caller pushes
  that notice with a stable per-worker/day id (`:968-982`) and adds only `settled.amountCents` to
  `wagesPayableCents` (`:967`). A worker-level `reviewState` stamped by `verifyTask` is an
  independent full-accrual withholding path (`:404-406`).
- **Hold is backed and releasable.** `task-assignments.ts#taskAssignmentRetirable` (`:731-744`)
  refuses to retire a failed-unreviewed task or a `reviewed_bad` task while wages are held.
  `src/farmbench/engine/delegation.ts#verifyTask` (`:266-465`) is the sole writer of the review flag:
  on a successful owner review of a failed critical task it computes `releaseCents` bounded by the
  task's priced hours and the seam balance (`:406-412`), decrements `withheldPayCents` (`:420-425`)
  and restores `wagesPayableCents` (`:438-443`). `assertWithholdingReconciled` (`:448`) then checks
  an escrow still has an unreviewed failure behind it.
- **Agent visibility.** `crewPayRampProjection` publishes `withheldPayCents` and `payAccruedCents`
  per hand (`observe-alerts.ts:4342-4356`); `pay_payroll` publishes `reviewWithheldCents`
  (`labor-payroll.ts:215-218`).

## Gaps

- `assertWithholdingReconciled` is called only from `verifyTask` (`delegation.ts:448`), not from the
  Night settlement path or the invariant hub. A future writer of `withheldPayCents` could escape the
  reconciliation check until a review happens. Low risk today (one writer).
- Withheld pay is not automatically re-paid: release requires a `verify_task` call with `outcome:
  'ok'` by the owner (or a policy-qualified foreman). This is intentional and documented; the agent
  must perform the review to recover the money.

## Fix

- Call `assertWithholdingReconciled` from `createLaborSystem` after the Night worker loop
  (`labor-system.ts:984`) for every employed hand, so an unbalanced escrow fails at the phase
  boundary.

## Resolved since prior audit

- Prior finding "withheld pay has no release path in settlement" is **resolved**:
  `verifyTask` now releases the hold and restores `wagesPayableCents`
  (`delegation.ts:403-443`); `machinery-labor.md#Worker performance and coaching` line 45 confirms
  the single-authority design.

## Evidence

source-verified (`labor.ts:399-441,449-495`; `labor-system.ts:651-666,956-984`;
`delegation.ts:266-465`).
