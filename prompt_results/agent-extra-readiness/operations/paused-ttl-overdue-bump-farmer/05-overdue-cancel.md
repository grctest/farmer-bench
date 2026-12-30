# 5. Overdue cancel — is an order cancelled past `OVERDUE_AUTO_CANCEL_DAYS`?

**Verdict: works, with a one-day doc mismatch.** A dated overdue order is
cancelled by the Night pass once it has been overdue for more than 21 days
(`overdueDays > 21`), i.e. on its 22nd overdue day. The code and unit tests
agree with 22; the doc says "cancel at `OVERDUE_AUTO_CANCEL_DAYS` days" (21).

## What the design says

`lat.md/scheduler.md#Carry-over and resume` (line 69): "Overdue orders gain a
nightly priority bump up to `OVERDUE_BUMP_CAP` and cancel at
`OVERDUE_AUTO_CANCEL_DAYS` days." `overdueDays` is "whole days past due".

## What the code does

- `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS = 21`
  (line 128).
- `#overdueCancelDue` (lines 570–579) requires `isOverdue(...) &&
  overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS` — a strict `>`.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (lines
  ~2416–2438) calls `overdueCancelDue(...)`, then
  `cancelWorkOrder(carried, 'overdue_window_closed')` and emits an
  `OVERDUE_ORDER` notice.
- `tests/unit/engine/queue-discipline.test.ts` (lines ~335–336) pins the
  current behaviour:
  `expect(overdueCancelDue(dated, 10 + OVERDUE_AUTO_CANCEL_DAYS)).toBe(false)`
  and true at `+ 1`.

## Probe evidence — `runtime-probed (seeded tick)`

`probes/probe-paused-ttl-and-bump.seed1.out`:

```json
"stillQueuedAtOverdueDay21": {
  "day": 22, "overdueDays": 21, "status": "queued",
  "priority": 7, "overdueBumps": 7
},
"cancelledAt": {
  "day": 23, "overdueDays": 22, "status": "cancelled",
  "priority": 7, "overdueBumps": 7
}
```

`probes/probe-repair-resume-and-settlement.seed1.out` shows the cancel notice:
`"WO-OVERDUE overdue 22 days; auto-cancelled"`, `pausedReason:
"overdue_window_closed"`, and no ledger row posted.

## Gap found here

1. **One-day off-by-one against the doc** (F6): the boundary is `>` rather than
   `>=`, so an order that has been overdue exactly `OVERDUE_AUTO_CANCEL_DAYS`
   days survives another night. Either change `overdueCancelDue` to `>=` and
   update the committed test, or change the doc to "after 21 overdue days".
2. **Overdue cancel is unreachable for undated field orders** for the same
   reason as stage 4 (F2): `isOverdue` is false when `dueDay === null`.
3. **No settlement/notice breakdown**: the cancellation is status + notice only,
   like the paused TTL cancel; `sunkCostCents` is not involved on this path.

