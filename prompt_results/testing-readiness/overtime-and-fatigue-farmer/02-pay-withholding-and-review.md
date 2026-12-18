# 02 - Pay withholding and critical review

## Intent (docs)

`lat.md/machinery-labor.md#Labor`: `settleWorkerPay` withholds accrued wages when
`verifyTask` stamped a failed critical review, escrowing them as `withheldPayCents` and
emitting a notice whose enabling tool is `verify_task`; `verifyTask` is the sole writer of
that review flag. `lat.md/scheduler.md#Supervisor hierarchy`: the Night labour pass calls
`advanceDelegationNight` so critical unreviewed work fails closed.

## Source truth

- `src/farmbench/engine/labor.ts#settleWorkerPay` (lines 399-441): `reviewFailed` reads
  `reviewState === 'failed' | 'reviewed_bad'`; an explicit `failedCriticalPayCents` wins;
  withheld is clamped to `[0, accrued]`; pay is cleared, `lastSettledPayCents` set, and
  `withheldPayCents` accumulates with a `CRITICAL_TASK_REVIEW_FAILED` notice.
- `src/farmbench/engine/labor-system.ts` (lines 959-983): the Night pass prices
  `failedReviewWithholdingCents` from the worker's failed critical tickets and calls
  `settleWorkerPay`, adding only the released amount to `wagesPayable`.
- `src/farmbench/engine/delegation.ts#verifyTask` (lines 266-465): only the owner or a
  properly authorised manager can review; a failed critical ticket is reopened by an
  owner `ok` review, and the released amount is added back to `wagesPayableCents` and
  removed from `withheldPayCents` (lines 388-444). `assertWithholdingReconciled` (labor.ts
  lines 449-474) refuses escrow without an unreviewed failed or reviewed-bad task.
- `src/farmbench/engine/delegation.ts#advanceDelegationNight` (lines 580-608) closes
  overdue tickets, auto-verifying only under `nightAutoVerify`; otherwise critical work is
  failed closed.

## Runtime probe

`settleWorkerPay` on a worker with `reviewState: 'failed'` and 16,000c accrued:

```
{"amountCents":0,"withheldCents":16000,
 "notice":{"code":"CRITICAL_TASK_REVIEW_FAILED","enablingTool":"verify_task"},
 "worker":{...,"payAccruedCents":0,"withheldPayCents":16000}}
```

## Assessment

Pass. Skipping review cannot avoid withholding: the Night pass fails critical unreviewed
work closed, the withheld amount is persisted with a reconciling invariant, and only a
review can release it back to the payable bill. The agent-visible notice names the remedy.
