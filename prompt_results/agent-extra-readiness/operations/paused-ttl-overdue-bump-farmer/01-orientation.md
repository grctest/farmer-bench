# 01 — Orientation

## Question
Does the agent see paused/overdue status, day counters and resume rules before acting?

## Documented intent
Docs: `lat.md/scheduler.md#Carry-over and resume` and `#Scheduling loop` — pause age, overdue notices, bounded bump.

## Source-verified trace
`get_action_capacity` emits `pausedOrders` with `pausedDay` and `predictedClearTick` (`registry/scheduler.ts`:224-238); `buildObservation` projects work orders/deadlines/notices. Night emits `STALE_PAUSED_ORDER`/`OVERDUE_ORDER` notices (`scheduler/index.ts`:1906-1913,1963-1990). `pausedDays`:260-277 and `overdueDays`:402-417 compute counters.

## Runtime probe
Runtime-probed (`--seed 1`, day 1): observation had 6 deadlines; capacity tool exposed the pausedOrders field (empty on fresh farm).

## Verdict
**WORKS** — counters and notices are surfaced; `overdueBumps` itself is only on the work-order record, not in the capacity readout.

## Finding and fix
Add `overdueBumps`/`daysOverdue` to the pausedOrders readout.

**Fix:** Low
