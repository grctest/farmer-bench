# 01 — Orientation

## Question
Does the agent see paused/overdue status, day counters and resume rules before acting?

## Documented intent
`lat.md/scheduler.md#Carry-over and resume` and `#Scheduling loop`: pause age, overdue notices, bounded bump.

## Source-verified trace
`src/farmbench/tools/registry/scheduler.ts#get_action_capacity:225-239` emits `pausedOrders` with `pausedDay` and `predictedClearTick` (from `carry-over.ts#predictedClearTick:379-397`) and `autoCancelPausedDays` (`:1099,1128`). `buildObservation` projects work orders/deadlines/notices. Night emits `STALE_PAUSED_ORDER` (`:1906-1913`) and `OVERDUE_ORDER` (`:1963-1990`) notices. `pausedDays:260-277` and `overdueDays:402-417` compute counters; `overdueBumps` lives on the work order but is not in the capacity `pausedOrders` rows.

## Runtime probe
**runtime-probed:** `--seed 1` → `get_action_capacity` `pausedOrders: []` on a fresh farm; `get_work_order_resume` returned `autoCancelPausedDays:21`.

## Verdict
**WORKS (Low caveat).** Counters/notices are visible; add `overdueBumps`/`daysOverdue` to the pausedOrders readout.

## Fix
Expose `overdueBumps` and `daysOverdue` in the `pausedOrders` rows.

**Evidence:** source-verified + runtime-probed.
