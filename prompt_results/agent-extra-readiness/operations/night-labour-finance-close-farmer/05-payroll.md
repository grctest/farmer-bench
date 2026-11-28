# Payroll

**Audit lens:** night labour finance close farmer  
**Stage verdict:** Partial: reviewed-state path works, scope is one-night  
**Evidence:** source-verified

## What the design promises

`lat.md/machinery-labor.md#Labor:35` says `settleWorkerPay` withholds accrued wages when `verifyTask` stamped a failed critical review.

## What I checked against current source

- `settleWorkerPay` (`labor.ts:169-211`) consumes `worker.reviewState` written only by `verifyTask` (`delegation.ts:338-354`) and withholds once per Night (source-verified).
- `labor-system.ts:1048-1055` overrides that with a task-derived amount computed from a one-night diff subset (source-verified).
- `assertWithholdingReconciled` (`labor.ts:221-246`) guards release (source-verified).

## Verdict

Partial: reviewed-state path works, scope is one-night.

## Related findings

F1
