# 1. Orientation — can the agent see paused orders, gates and age?

**Verdict: works.** A paused order is visible on three public surfaces: the
observation (`buildObservation` → `carryover` and `workOrders`), the paged
`get_work_orders` read, and the pre-flight `get_work_order_resume` /
`get_night_resume_plan` reads.

## What the design says

`lat.md/scheduler.md#Carry-over and resume` promises that paused or overdue
orders carry forward with bounded auto-cancel and explicit resume rules, and
`lat.md/tools.md#Observations` says the observation projects "work orders,
alerts, deadlines, notices…" through `buildObservation`. The engine's own contract
is `lat.md/scheduler.md#Work orders` plus `lat.md/simulation.md#Phase clock`:
the agent acts only through the phase-gated tool registry.

## What the code does

- `src/farmbench/engine/observe.ts#carryoverObservation` builds the compact
  `carryover` slice whenever an order is paused, overdue, or has a stale
  `dueYearIndex`. It emits `id`, `status`, `operation`, `machineId`,
  `pausedReason`, `pausedDay`/`pausedYearIndex`, `pausedDays`,
  `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`,
  `autoCancelDays`, `windowOpen` and `nextEnablingTool`
  (`resume_work_order` while the window is open, else
  `get_work_order_resume`).
- `src/farmbench/engine/observe.ts#buildObservation` merges the same state into
  the `workOrders` array, including `resumeConditions`, `pausedDay`,
  `pausedYearIndex`, `overdueBumps` and `bumpsRemaining`.
- `src/farmbench/tools/registry/observe.ts` exposes `get_work_orders`
  (phase `*`, read-only, paged). `src/farmbench/tools/registry/scheduler.ts`
  exposes `get_work_order_resume` (phase `*`, read-only) and
  `get_night_resume_plan` (phase `N`, read-only).

## Probe evidence — `runtime-probed (dispatcher)`

`probes/probe-orientation-conditions.seed1.out` (seed 1, `WO-001` created via
`start_work_order` → `activate_work_order`, then `pause_work_order`):

```json
"carryoverObservation": {
  "orders": [{
    "id": "WO-001", "status": "paused_operator",
    "pausedReason": "storm warning", "pausedDays": 0,
    "machineHoldRemainingDays": 5, "overdueDays": 0,
    "overdueBumps": 0, "bumpCap": 7, "autoCancelDays": 21,
    "windowOpen": true, "nextEnablingTool": "resume_work_order"
  }]
}
```

The same order's `get_work_orders` row carried
`"resumeConditions": {"min_soil_temp": 50, "wind_below": 0.5}`.

## Gaps found here

1. **The two orientation views split the paused facts.** The `carryover` slice
   does not include `resumeConditions` (`carryoverHasResumeConditions: false` in
   the probe); the gate lives only on the larger `workOrders` row. A compact
   observation reader cannot tell *why* a paused order is held without a second
   `get_work_orders` call. Cheapest fix: copy `resumeConditions` into
   `carryoverObservation` (see F5 in findings).
2. **`machineHoldRemainingDays` is off by one against the release rule.** At
   `pausedDays = 5` the observation reports `0` remaining
   (`Math.max(0, MACHINE_HOLD_DAYS - age)`), while `isStale` releases the machine
   only at `age > MACHINE_HOLD_DAYS` (age 6). `probes/probe-night-bounds.seed1.out`
   confirms `age5` still has `machineId: "grain_truck_25t"` and `age6` has
   `machineId: null, stale: true`.
3. **No surfaced overdue-cancel countdown.** `overdueDays` is shown but the
   remaining days until `OVERDUE_AUTO_CANCEL_DAYS` are not. The agent must
   subtract 21 itself.
4. **`pause_work_order` cannot produce a weather or zone pause.** The
   `pause_work_order` handler hard-codes the kind to `'operator'` even when the
   reason reads "storm warning"; the probe's `pausedStatusAfterWeatherReason` is
   `"paused_operator"`. A tool-driven pause therefore always follows the
   no-auto-resume operator semantics (see F3).
