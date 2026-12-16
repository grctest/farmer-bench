# Pay withholding and task review

Covers `lat.md/machinery-labor.md#Labor` and `lat.md/scheduler.md#Supervisor hierarchy`
(committed-artifact) against source (source-verified).

## Withholding

`settleWorkerPay` (`src/farmbench/engine/labor.ts:391`):

- reads `payAccruedCents`;
- withholds when `reviewState` is `failed`/`reviewed_bad`, or when the caller passes a
  `failedCriticalPayCents` amount;
- moves the withheld amount into `withheldPayCents`, emits a
  `CRITICAL_TASK_REVIEW_FAILED` notice naming `verify_task`, and pays the rest.

## Review authority

`verifyTask` (`src/farmbench/engine/delegation.ts:266`) is the sole writer of the review
state: it validates authority through the org tree (owner or the operator's manager),
foreman/autonomy policy, task status and terminal states. `advanceDelegationNight` fails
critical work that was never reviewed, so skipping review is not a way to keep pay.

## Release

The delegation Night pass releases escrowed pay when the review is later satisfied
(`delegation.ts:409-423`), decrementing `withheldPayCents`. Escrow is not a permanent
confiscation, and `withheldPayCents` is the only wage-escrow seam.

## Observed outcome

Skipping a critical review does not avoid withholding: the unreviewed task fails at Night,
and pay is held until a lawful review releases it.
