# Stage 5 - Payroll

Does `settleWorkerPay` consume reviewed delegation outputs, not unreviewed ones?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Night settlement inside the labour system; `pay_payroll` releases the payable. |
| Registration/availability | `src/farmbench/engine/labor.ts:351-393`; caller `src/farmbench/engine/labor-system.ts:927-951`. |
| Handler | `settleWorkerPay(worker, failedCriticalPayCents?)`: explicit failed amount wins; else worker `reviewState` failed/reviewed_bad withholds accrued. Returns amount released, amount withheld, and a notice descriptor. |
| Engine mutation | Clears `payAccruedCents` and `reviewState`, adds `withheldPayCents`, sets `lastSettledPayCents`. |
| Scheduler/Night caller | Once per employed worker per Night. |
| Persisted state/invariants | `assertWithholdingReconciled` requires an unreviewed failed task or a reviewed-bad outcome behind withheld pay (`src/farmbench/engine/labor.ts:403-428`). |
| Observation/alert | `CRITICAL_TASK_REVIEW_FAILED` notice with `verify_task`. |
| Ledger/NAV | Withheld amount does not become `wagesPayableCents`; released amount does. |
| Source symbol | `src/farmbench/engine/labor.ts#settleWorkerPay`; `#failedReviewWithholdingCents`. |
| Evidence class | source-verified. |

## Trace

On the failure Night, payroll consumes the delegation output: `reviewFailedState` is exactly the just-failed tasks, and `failedReviewWithholdingCents` prices their hours at the worker's wage. Reviewed-ok work pays in full.

The authority is not durable (finding F16-1). `reviewFailedState` is filtered to `justFailedTaskIds` (`src/farmbench/engine/labor-system.ts:623-638`), and `settleWorkerPay` clears `reviewState`. On the next Night a still-unreviewed failed task is no longer "new", so `failedCriticalPayCents` is undefined and the worker's review flag is gone - new wages pay in full while the review is still outstanding.

This stage is partially functional.
