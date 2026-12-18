# Stage 6 — Overdue cancel: is `OVERDUE_AUTO_CANCEL_DAYS` honored before cancellation?

**Verdict: live on every Night tick, with a one-day boundary difference from the pause cap.**

## Design intent

`lat.md/scheduler.md#Carry-over and resume` line 69: overdue orders gain a nightly priority bump
up to `OVERDUE_BUMP_CAP` and cancel at `OVERDUE_AUTO_CANCEL_DAYS` days; line 74 says cancelled
order kind/threshold is shared with the resume check. Line 105 of the source comment says the
overdue constant "mirrors `AUTO_CANCEL_PAUSED_DAYS`".

## What works (source-verified)

- `carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS = 21` (108), `#OVERDUE_BUMP_CAP = 7` (117).
- `#overdueDays` (529–544) counts whole days past the due date on absolute run days; if no
  `dueYearIndex` is stamped it uses the legacy same-year subtraction. The Night pass anchors
  `dueYearIndex` the first time a dated order is observed overdue (scheduler/index.ts:2382–2390),
  so cross-year arithmetic stays correct.
- `#overdueCancelDue` (550–559) requires `isOverdue` (work-orders.ts:1624–1639, which excludes
  terminal statuses) and the day horizon.
- Live caller chain: `createSchedulerSystem#run` (scheduler/index.ts:2398–2437) →
  `overdueCancelDue` → `cancelWorkOrder(carried, 'overdue_window_closed')` + `OVERDUE_ORDER`
  notice; else `priority += 1` / `overdueBumps += 1` while `bumps < OVERDUE_BUMP_CAP`, with a
  distinct "bump budget spent" notice. `carryoverObservation` publishes `overdueDays`,
  `overdueBumps`, `bumpCap` and `autoCancelDays` to the agent (observe.ts:3770–3773).
- `tests/unit/engine/queue-discipline.test.ts:330–346,349–381,384–...` pins the horizon, the
  bump cap and cancellation (read only, not run).

## What is broken or missing

- **F6 (medium):** `overdueCancelDue` uses `overdueDays(...) > 21` (carry-over.ts:557), so an
  overdue order cancels at day 22, while a paused order cancels at `pausedDays >= 21`
  (`isPastAutoCancelThreshold`, 99–101). Both constants equal 21 and the docs call them
  mirrored; the boundaries are not the same.
- **F5 (medium):** the Night cancellation calls `cancelWorkOrder` directly rather than
  `applyResumeCancel`, so the "single cancel path" and the documented shared comparator are not
  used by this path.
- The two Night notice kinds (`STALE_PAUSED_ORDER`, `OVERDUE_ORDER`) do not carry the
  `cancelParityKindForOrder` kind claimed by `lat.md/scheduler.md` line 74 (F7).

## How to fix

- Choose one boundary convention (`>=` recommended) for both caps, keep the tests in lockstep,
  and document the chosen day explicitly in `lat.md/scheduler.md#Carry-over and resume`.
- Route the overdue cancel through the shared cancel helper and stamp the parity kind in the
  notice data.

## Evidence labels

source-verified + committed-artifact (tests read, not run); no runtime probe.
