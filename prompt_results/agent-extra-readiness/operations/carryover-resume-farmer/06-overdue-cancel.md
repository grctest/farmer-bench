# 6. Overdue cancel — is `OVERDUE_AUTO_CANCEL_DAYS` honoured?

**Verdict: works, with an off-by-one against the published wording.** The Night
pass raises an overdue order's priority by one per night up to
`OVERDUE_BUMP_CAP = 7`, then auto-cancels it once it is *more than* 21 days past
its due day (the 22nd day past due).

## What the design says

`lat.md/scheduler.md#Carry-over and resume`: "Overdue orders gain a nightly
priority bump up to `OVERDUE_BUMP_CAP` and cancel at `OVERDUE_AUTO_CANCEL_DAYS`
days." `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS`
documents 21 days; `#OVERDUE_BUMP_CAP` documents 7 one-per-night boosts.

## What the code does

- `src/farmbench/engine/scheduler/carry-over.ts#overdueDays` computes whole days
  past `dueDay` on absolute run days, so it crosses the year boundary.
- `#overdueCancelDue` returns `isOverdue(...) && overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS`
  — a strict inequality, so the order cancels on day 22 past due, not day 21.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (Night pass,
  ~line 2413) handles it: if `overdueCancelDue`, call
  `cancelWorkOrder(carried, 'overdue_window_closed')` and push an
  `OVERDUE_ORDER` notice; otherwise bump `priority` and `overdueBumps` up to
  `OVERDUE_BUMP_CAP`, emitting an `OVERDUE_ORDER` notice either way.
- `src/farmbench/engine/scheduler/work-orders.ts#isOverdue` excludes terminal
  statuses and compares on absolute due day.
- `src/farmbench/engine/observe.ts#carryoverObservation` publishes `overdueDays`,
  `overdueBumps` and `bumpCap`.

## Probe evidence — `runtime-probed (seeded tick)`

`probes/probe-night-bounds.seed1.out` (queued order, `dueDay = 1`, one
seed-1 scheduler Night tick per day from day 3 to day 23):

| day | overdueDays | status | priority | overdueBumps |
|---|---|---|---|---|
| 3 | 2 | queued | 1 | 1 |
| 9 | 8 | queued | 7 | 7 |
| 10–22 | 9–21 | queued | 7 | 7 |
| 23 | 22 | cancelled | 7 | 7 |

So the bump stops exactly at 7 and the cancel fires on day 23 (22 days overdue),
matching `overdueDays > 21`. The probe also confirms the paused-TTL branch
separately cancels a paused order at exactly `>= 21` days
(`age21 → cancelled`, reason `stale_paused_order`).

## Gaps found here

1. **Threshold wording mismatch.** The doc says orders "cancel at
   `OVERDUE_AUTO_CANCEL_DAYS` days" (21) while
   `#overdueCancelDue` uses `>` and cancels at 22. Either change the comparator
   to `>=` (to align with `isPastAutoCancelThreshold`) or document "after 21
   overdue days". Because `isPastAutoCancelThreshold` uses `>=` for paused
   orders, the two published caps currently disagree by one day.
2. **Overdue cancel scores no sunk cost and carries no enabling tool.** The
   notice has code `OVERDUE_ORDER`, no `enablingTool`, and calls
   `cancelWorkOrder` directly (not `applyResumeCancel`), so no ledger entry is
   posted (see findings F2/F6). A text-only agent gets a notice that says
   "auto-cancelled" without a next step.
3. Overdue cancel is evaluated for every non-terminal dated order, including one
   already past its paused TTL in the same pass; the paused TTL branch runs
   first, so a paused overdue order is labelled `stale_paused_order` rather than
   `overdue_window_closed`. Not a correctness defect, but the two labels can
   mask each other in evidence.
