# Stage 4 — Overdue bump

## Question

Does a dated work order gain +1 priority each night up to `OVERDUE_BUMP_CAP`, stop at the cap, and auto-cancel at `OVERDUE_AUTO_CANCEL_DAYS` — including past day 365?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (line 41): "Overdue orders gain a nightly priority bump up to `OVERDUE_BUMP_CAP` and cancel at `OVERDUE_AUTO_CANCEL_DAYS` days." `carry-over.ts:29-36` describes the bump as a bounded visibility boost and `:22-27` the auto-cancel horizon. `work-orders.ts:287-292` notes `overdueBumps` is a lifetime budget, "reset is unnecessary". The night pass at `scheduler/index.ts:1051-1090` emits the bump notice and the `overdue_window_closed` cancellation.

## What works

- Pre-boundary the cap is honored exactly. The overdue probe seeded a `proposed` order with `dueDay=350` at `--seed 1` and stepped nights: at `0:355` `priority=4, overdueBumps=4`; at `0:365` `priority=7, overdueBumps=7`. No further bump was added on later year-0 nights — `OVERDUE_BUMP_CAP = 7` is a real ceiling.
- The bump is durable state (`overdueBumps` on `WorkOrderState`) and the night notice code `OVERDUE_ORDER` is emitted from a live caller at `index.ts:1078-1088`.

## What is broken or missing for an AI agent

- `isOverdue(order, currentDay)` (`work-orders.ts:1140-1148`) compares `currentDay > order.dueDay` on crop-year days; `overdueDays` and `overdueCancelDue` (`carry-over.ts:270-290`) do the same. At `1:7` an order due on `0:350` has a true 22 days overdue but the helper probe returned `overdueDays: 0` and `overdueCancelDue: false`. The 21-day auto-cancel never fires.
- The overdue probe's end state at `1:26` (true 41 days overdue) still shows `status: 'proposed'`, `priority: 7`, `overdueBumps: 7`, and no `overdue_window_closed` notice — the counter froze at the cap only because `isOverdue` turned false, not because the cap logic continued to be evaluated. A stalled order can now pin the queue head indefinitely past the boundary, the exact failure the cap/horizon are meant to prevent.
- `WorkOrderState` has `dueDay` but **no** `dueYearIndex` field (grep across `work-orders.ts` finds none), so there is no way to express "due on day 350 of year 0" unambiguously. The doc comment "Absolute crop-year day the order is due" (`work-orders.ts:272`) does not match the implementation.
- The agent's work-order view publishes `priority` and `dueDay` (`observe.ts:868-869`) but not `overdueBumps` or a real `overdueDays`, so it cannot distinguish "bump budget spent" from "bump stopped because the year rolled".

## Fix

1. Add `dueYearIndex: number | null` to `WorkOrderState` and have `createWorkOrder` / work-order tools write it from `clock.yearIndex`.
2. Change `isOverdue`, `overdueDays`, and `overdueCancelDue` to take a clock coordinate and compare absolute days; update the live caller at `scheduler/index.ts:1058-1068` and the message at `:1067`.
3. Publish `overdueDays` and `overdueBumps` in `WorkOrderObservation` and in the `OVERDUE_ORDER` notice so the agent sees the cap and remaining horizon.

## Evidence citations

`carry-over.ts:22-36,270-290`; `work-orders.ts:272,287-292,1140-1148`; `scheduler/index.ts:1051-1090`; probes `overdue.ts` (bumps 4→7 at 0:355→0:365, frozen at 1:26, no cancel notice) and `probe-helpers.ts` (`overdueDays=0`, `overdueCancelDue=false` at 1:7 vs true 22 d).
