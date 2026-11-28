# Pay withholding — overtime-and-fatigue farmer

## Verdict

**Guarded.** Unreviewed critical work fails at Night and withholds the corresponding pay.

## Design intent (lat.md)

`lat.md/machinery-labor.md#Labor` covers pay settlement; `lat.md/community-welfare.md#Owner work capacity` covers the owner's delegated review obligation; prompt §3.2 requires `settleWorkerPay` and `verifyTask` to withhold pay for unreviewed critical work.

## Current-source verification

- **source-verified** `delegation.ts:221` `verifyTask` stamps the worker's last manual review outcome; `labor.ts:165-169` notes it is the sole writer of that stamp.
- **source-verified** `labor.ts:249-266` `failedReviewWithholdingCents` prices the hold from task hours; `settleWorkerPay:169-...` applies it during settlement; `labor-system.ts` invokes settlement at Night, and unreviewed critical work fails there (`delegation.ts:412`).
- **source-verified** `assertWithholdingReconciled` (imported in `delegation.ts:11`) keeps the hold consistent with worker state.

## Observed state changes / rejection codes / score effects

- **source-verified:** skipping `verifyTask` on a critical task → Night failure, `withheldPayCents > 0` priced from hours, and a `CRITICAL_TASK_REVIEW_FAILED`-style notice; no pay released for that task.
- **Rejection codes:** Night-review failure code plus withholding notice; no silent payment.
- **Score effect:** withheld pay reduces worker cash outflow; lost production is reflected in the run score.

## Gap

No functional gap. The review obligation is enforced at settlement, not merely advertised.

## Fix direction (prose only)

None required.

**Evidence: source-verified.**
