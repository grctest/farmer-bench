# 2. Pause creation — does a breakdown or operator gap start a running TTL clock?

**Verdict: works.** Every machine breakdown, operator-exhaustion, qualification
loss, trafficability and tool pause routes through `pauseWorkOrder` with the
current day and year, and `carryover.ts#pausedDays` derives the age from that
stamp. The tool-driven pause does mislabel weather reasons as operator pauses
(F4).

## What the design says

`lat.md/scheduler.md#Work orders` says an order tracks status, progress and
resume conditions. `lat.md/scheduler.md#Carry-over and resume` says paused or
overdue orders carry forward with bounded auto-cancel, and
`AUTO_CANCEL_PAUSED_DAYS` is 21. `lat.md/machinery-labor.md` records that a
breakdown pauses bound work and a completed repair resumes the persisted
`repairResumeWorkOrderIds` (B489).

## What the code does

- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` pauses active
  orders on frozen ground, grounded machines, breakdowns, fires and dry tanks
  (around lines 583–650), all with
  `pauseWorkOrder(order, 'operator', reason, clock.day, clock.yearIndex)`.
- `src/farmbench/engine/scheduler/index.ts#runScheduler` pauses an active order
  on exhausted/injured/ill operator (`operator_exhausted`), no-show, lost
  qualification, trafficability, missing/broken machine and failed capability
  verdict (lines ~880–1075). Every call stamps `completedClock.day` and
  `completedClock.yearIndex`.
- `src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder` (lines 847–872)
  sets the status, releases the operator for weather/zone pauses, and writes
  `pausedReason`, `pausedDay`, `pausedYearIndex`.
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` →
  `pause_work_order` handler (lines 462–505) calls `pauseWorkOrder(order,
  'operator', reason, state.clock.day, state.clock.yearIndex)`.
- `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (lines ~390–420)
  computes `absoluteRunDay(current) - absoluteRunDay(paused)` so a pause that
  crosses the year boundary still ages.

## Probe evidence — `runtime-probed (seeded tick)`

`probes/probe-pause-creation.seed1.out`:

```json
{
  "machinePause": {
    "status": "paused_operator", "pausedReason": "machine breakdown",
    "pausedDay": 10, "pausedYearIndex": 0
  },
  "operatorGapPause": {
    "status": "paused_operator", "pausedReason": "operator_exhausted",
    "pausedDay": 10, "pausedYearIndex": 0
  }
}
```

Both paths stamp the same clock day/year the order was paused, so the TTL clock
starts on the next tick's `pausedDays` computation.

`probes/probe-dispatcher-resume-loop.seed1.out` shows the public tool pause:

```json
"pauseCreation": {
  "status": "paused_operator", "pausedReason": "storm warning",
  "pausedDay": 1, "pausedYearIndex": 0
}
```

The clock is running (`pausedDay` is stamped), but the status is
`paused_operator` even though the reason says "storm warning" — the pause-kind
mapping documented in `carry-over.ts#pausedKindForReason` is never called (F4).

## Gaps found here

1. **`pause_work_order` hardcodes the operator kind** (F4), so the agent cannot
   create a weather/zone pause through the tool and cannot exercise the
   auto-resume behaviour those kinds are meant to have.
2. **No notice for the runScheduler machine-breakdown branch.** The
   `machine === undefined / machine breakdown` branch at lines ~1025–1048
   replaces the order without pushing a `WORK_ORDER_PAUSED` notice or enabling
   tool, unlike the operator-exhausted/no-show branches. The observation alert
   does surface the paused order, so this is a diagnostics gap, not a dead end.
3. **The pause TTL cannot expire an order with a null `pausedDay`** (`if
   (isPaused && pausedDay !== null && pausedDays(...) >= 21)` in
   `scheduler/index.ts` ~2371). New pauses always stamp the day; restored
   legacy orders with a missing stamp would sit paused forever.

