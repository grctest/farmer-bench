# Path: pay withholding on critical work

Scope: whether unreviewed or failed critical work withholds pay. Docs:
`lat.md/machinery-labor.md#Labor`,
`lat.md/community-welfare.md#Owner work capacity`.

## Settlement

`settleWorkerPay(worker, failedCriticalPayCents?)`
(`src/farmbench/engine/labor.ts:364-406`):

- an explicit `failedCriticalPayCents` wins; otherwise a worker
  `reviewState` of `failed` or `reviewed_bad` withholds all accrued pay
  (`:368-375`),
- the hold is escrowed into `withheldPayCents` and a
  `CRITICAL_TASK_REVIEW_FAILED` notice with `enablingTool: 'verify_task'` is
  emitted (`:389-404`),
- the Night caller computes `failedReviewWithholdingCents` from failed tasks
  not reviewed OK (`:443-462`) and passes it (`labor-system.ts:976-984`).

## Review

`verifyTask` (`src/farmbench/engine/delegation.ts:227-426`) is the sole writer
of the review flags:

- manager authority, availability, autonomy policy and the review-score floor
  are checked before stamping (`:318-348`),
- it stamps the task `reviewState` and the worker `reviewState`
  (`:349-390`),
- an owner `ok` review reopens a failed critical ticket and releases the hold,
  bounded by the task's possible withholding (`:364-373`, `:399-404`),
- `assertWithholdingReconciled` refuses a hold with no unreviewed failed task
  (`labor.ts:416-441`, called at `delegation.ts:408-410`).

Overdue unreviewed critical tasks fail closed in the Night pass:
`advanceDelegationNight` marks them `failed` unless a live foreman's policy
auto-verifies them (`delegation.ts:440-483`), and the failed task is then
included by `failedReviewWithholdingCents`.

## Assessment

PASS for objective 2: skipping review does not release pay for critical work;
the Night pass converts an overdue unreviewed critical task into a failed one
that is withheld, and only an authorised `ok` review releases the escrow.

Runtime behaviour not re-probed.
