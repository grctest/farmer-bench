# Pay withholding and critical review

## Scope

`settleWorkerPay` and `verifyTask` must withhold pay for unreviewed critical work and release it only on review.

## Design anchors (read first)

- `lat.md/machinery-labor.md#Labor` — "`settleWorkerPay` withholds accrued wages when `verifyTask` stamped a failed critical review, escrowing them as `withheldPayCents` and emitting a notice whose enabling tool is `verify_task`; `verifyTask` is the sole writer of that review flag, so release and withholding share one authority."
- `lat.md/scheduler.md#Supervisor hierarchy` — the Night labour pass calls `advanceDelegationNight` so critical unreviewed work fails closed.
- Source: `src/farmbench/engine/labor.ts#settleWorkerPay` (line 402), `#failedTaskWithholdingCents` (line 486), `#failedReviewWithholdingCents` (line 498), `#assertWithholdingReconciled`; `src/farmbench/engine/delegation.ts#verifyTask` (line 270), `#advanceDelegationNight` (line 602); `src/farmbench/engine/labor-system.ts#createLaborSystem` (line 601, `justFailedTaskIds` line 688, `failedReviewWithholdingCents` line 996, `settleWorkerPay` line 1000); `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` (line 57, critical flag); `src/farmbench/tools/registry/delegation.ts#verify_task` (line 69); `src/farmbench/tools/registry/labor-payroll.ts#pay_payroll` (line 19).

## Source verification

- `TASK_KIND_SPECS` marks `night_check`, `lambing_watch`, `scouting_transect`, `spray`, `spray_guard`, `harvest_support` and `ditch_mowing` as `critical: true`.
- `advanceDelegationNight` only marks a task `failed` when it is **overdue** (`task.day < state.clock.day`) and `reviewPending(task)` is true; non-critical work becomes `done`, critical work fails closed.
- `failedReviewWithholdingCents` prices only `status === 'failed' && reviewState !== 'reviewed_ok'` tasks as `hours * hourlyWageCents`.
- `settleWorkerPay` computes `withheldCents = min(worker.payAccruedCents, failedCriticalPayCents)` and resets `payAccruedCents` to 0; the Night caller passes only the just-failed tasks from this Night.
- `verifyTask` releases `min(withheldPayCents, failedTaskWithholdingCents(worker, task.hours))` back to `wagesPayableCents`; an invalid outcome returns `VALIDATION_ERROR` before anything mutates.

## Runtime probe (seed `1`)

### Single critical chore (the ordinary one-day flow)

`ditch_mowing` is a critical chore. Assigned on day 1 with 8 h, `targetId: F-001`, a specific instruction and a stop rule:

```text
assign critical OK {"taskId":"TASK-0-1-1","kind":"ditch_mowing","requestedHours":8,"effectiveHours":8,"payCents":16000,"workQuality":"good"}
after assign   fatigue 0, payAccruedCents 16000, taskStatus accepted, reviewState undefined
night day 1    taskStatus accepted, payAccruedCents 0, wagesPayableCents 16000, withheldPayCents 0
night day 2    taskStatus failed,  payAccruedCents 0, lastSettledPayCents 0, withheldPayCents 0, wagesPayableCents 16000, notices [] (no CRITICAL_TASK_REVIEW_FAILED)
verify_task ok taskStatus verified, reviewState reviewed_ok, withheldPayCents 0, wagesPayableCents 16000 (unchanged)
```

Why: the task is paid at the Night it is assigned (task day == clock day, so not overdue yet). The next Night marks it failed, but `payAccruedCents` is already 0. `settleWorkerPay` can only hold current accrual, so the 16,000c was never withheld and no notice was emitted.

### Critical chore with a later accrual on the failure Night

Add an 8 h `water_round` on day 2 so 16,000c is accrued when the day-1 critical ticket fails:

```text
night1  taskStatus accepted, wagesPayable 16000, withheld 0
night2  tasks: TASK-0-1-1 (ditch_mowing) failed; TASK-0-2-1 (water_round) accepted
        lastSettledPayCents 0, withheldPayCents 16000, wagesPayableCents 16000
        notice: "W-H: 16000c withheld on failed critical work; verify_task releases the review hold"
verify_task ok  status verified, withheldPayCents 0, wagesPayableCents 32000
```

So the withholding path does execute, but it claws back the *next* day's accrual rather than the failed ticket's own pay.

### Negative controls

```text
verify_task outcome "maybe" -> VALIDATION_ERROR
verify_task taskId "TASK-NOPE" -> UNKNOWN_TASK
```

### Score and ledger effects

- `pay_payroll` against the 16,000c payable: `cashCents` 9,993,750 -> 9,976,790 (16,000c wages + 960c comp premium), `wagesPayableCents` -> 0. A second `pay_payroll` returns `VALIDATION_ERROR {"reason":"no wages payable"}`.
- `scoring.ts` includes unpaid `labour.wagesPayableCents` in obligations (`src/farmbench/engine/scoring.ts:1668-1700`), so wages settled but not paid reduce NAV; withholding a failed ticket's pay leaves that amount out of `wagesPayableCents` and therefore *raises* NAV until `verify_task` releases it, which makes skipping review the economically safer-looking choice for the operator.

## Status

- Evidence class: `source-verified` and `runtime-probed` (seed 1)
- Outcome: **the low-level `settleWorkerPay` / `verifyTask` mechanism works and fails closed, but finding F2 — unreviewed critical chore pay is already settled before the ticket can fail, so the withholding gate is unreachable on the common single-task flow.**

See [findings-and-fixes.md](findings-and-fixes.md) F2.

