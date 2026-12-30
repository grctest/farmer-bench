# Payroll

## Scope

Does `settleWorkerPay` consume reviewed delegation outputs, not unreviewed
ones — and does it pay once per Night?

## What the docs promise

`lat.md/finance-night.md#Insurance and payroll`: payroll penalties accrue for
late pay; the labour-reserve bond funds overtime draws only.
`lat.md/finance.md#Night settlement` puts the payroll passes in the fixed Night
order.

## Live code path (`source-verified`)

- `settleWorkerPay` (`src/farmbench/engine/labor.ts:402`) settles one worker's
  `payAccruedCents` at Night.
- Live caller: `src/farmbench/engine/labor-system.ts:1000` inside the Night
  worker map.
- The withhold input is built from the delegation pass's own output:
  - `justFailedTaskIds` = tickets that became `failed` during this Night's
    `advanceDelegationNight` (`labor-system.ts:687-702`);
  - `reviewFailedState` filters `taskAssignments` to those ids (line 703);
  - `failedReviewWithholdingCents(reviewFailedState, worker)`
    (`labor.ts:498`) sums `hours * hourlyWageCents` for them;
  - `settleWorkerPay(next, failedPayCents ?? undefined)` clamps at
    `payAccruedCents` and records the hold in `worker.withheldPayCents`.
- Because only newly-failed tickets are in `justFailedTaskIds`, the hold is
  once-per-Night; a ticket that failed on an earlier Night contributes zero.
- `verify_task` (`delegation.ts#verifyTask`) computes
  `releaseCents = min(withheldPayCents, hours * wage)` and moves it to
  `labour.wagesPayableCents`, calling `assertWithholdingReconciled` after.
- NAV: `withheldPayCents` is counted as an obligation in
  `outstandingObligationsCents` (`scoring.ts:1698-1706`), so the hold does not
  silently drop a liability from the score.

## Runtime evidence

`probes/probe-fail-closed-review.seed1.ts`, seed 1 dispatcher:

- After the failing Night: `worker.withheldPayCents = 4000`,
  `lastSettledPayCents = 0`, `wagesPayableCents = 0`.
- After `end_day` (leaving the reflection window) and
  `verify_task(taskId, 'ok')`: task becomes `verified`/`reviewed_ok`,
  `withheldPayCents = 0`, `wagesPayableCents = 4000`. The escrow is released,
  not re-paid twice, and `lastSettledPayCents` stays 0 until `pay_payroll`.

`probes/probe-year-fail-closed.seed1.ts`, seed 1, 365-day branch A: 120
failed tickets withheld a final `467000c` in total — consistent with one hold
per ticket (no nightly re-withholding).

## What works

- Payroll is computed from the reviewed delegation output (the failed-ticket
  escrow), not from a worker-level review label.
- The hold is once per Night and once per ticket; a later `verify_task` releases
  it exactly once.
- The held wages remain a scored obligation.

## What is broken or missing

- No defect found in `settleWorkerPay` itself. The only related issue is F1
  (the projection that predicts whether a ticket will be withheld).
- Residual risk: `settleWorkerPay` settles before `advanceWorkerPerformanceNight`
  runs (line 1000 vs. `runNightDomainPasses` line 561). That matches no
  documented contract, but it means the performance score for tonight's failure
  is only written after the wage hold; neither reads the other.

## Fixes

- None required for this stage.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`
- Outcome: works — reviewed/withheld delegation output is consumed once per
  Night and released once by `verify_task`

