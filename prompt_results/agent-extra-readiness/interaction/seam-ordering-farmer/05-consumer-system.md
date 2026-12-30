# 05 — Consumer system

**Stage:** trace `runScheduler`; confirm it reads the freshly produced state
rather than the previous tick's value.

**Status:** Fail — `runScheduler` reads the previous tick's `field.trafficable`
because it executes before `agronomy` in the same `runTick`.

## Source trace

- `src/farmbench/engine/scheduler/index.ts:2299` — `createSchedulerSystem`
  returns the `scheduler` TickSystem; `lat.md/scheduler.md#Scheduling loop`
  (line 57) is its contract.
- `:662` — `runScheduler(state, fieldHours, clock, resources, crops, seed,
  equipment)`.
- `:2299-2560` — the wrapper derives capacity, runs night automations / paused
  carry-over, then calls `runScheduler`.
- The trafficability gate appears four times, all reading the persisted field
  flag:
  - `:986` — pause an active order: `(!field.trafficable && !trafficOverrideFor(order))`
    → `pauseWorkOrder(order, 'weather', 'field not trafficable', ...)`
  - `:1264` — skip a queued order
  - `:1834` — skip resuming a paused order
  - `:1912` — skip a machine-breakdown resume
- `:609-616` — `workWindowGateForDispatch` passes the same
  `(field?.trafficable ?? true)` into `workWindowGateForOrder`, so spray/harvest
  work-window verdicts inherit the stale flag too.
- Soil-derived resume conditions also come from this tick's stale state:
  `observedConditionsForOrder` (`:550`) reads `state.fields[...].soil` and is
  called at `:1865`, `:1968`, `:2499`.

## What the probe showed

`probes/probe-02-same-tick-seam.seed1.out`:

- `stale_true_after_freeze`: scheduler saw `true` while agronomy wrote `false`
  in the same tick (`consumerSawFreshProducerValue: false`); the next tick the
  scheduler saw `false`.
- `stale_false_after_thaw`: scheduler saw `false` while agronomy wrote `true`
  (`consumerSawFreshProducerValue: false`); the next tick the scheduler saw `true`.

`probes/probe-05-order-progression.seed1.out`:

- On a saturated field with the persisted flag left `true` (the state the
  scheduler receives), a `till` order progressed **39.29%** (`orderStatus:
  "active"`); the fresh-flag control paused with `paused_weather` /
  `"field not trafficable"`.

## What works

- The gate itself is real and settles: a false flag does pause the order
  without progress and keeps the machine (`probe-05` control;
  `tests/property/engine/pass-distance.test.ts:91`).
- `trafficOverride` bypasses the gate consistently
  (`trafficOverrideFor`, `:596`).

## What is broken for an AI agent

- The consumer acts on a flag the producer overwrites later in the same tick:
  it will start a tick of work on ground agronomy just found frozen/saturated,
  or hold an order a tick after the field has drained/thawed.
- Booking has a different authority: `createOperationWorkOrder`
  (`src/farmbench/tools/registry-work-orders.ts:1100`) gates on
  `isTrafficable(field.soil)` (fresh), while the scheduler gates on
  `field.trafficable` (stale). A tool refusal on fresh soil and a scheduler
  dispatch on the stale flag can therefore disagree for the same field
  (`tests/unit/engine/enh-slice-06.test.ts:89` codifies the fresh-soil intent).

## Fix

Root: run the producer before the scheduler (see
[02-canonical-order.md](02-canonical-order.md)). Interim, make the scheduler
read the same authority the booking gate uses
(`isTrafficable(field.soil) || tileReopensField(...)`) so the two gates can
never diverge, and share one helper with `agronomy.ts:1491` rather than
re-deriving the predicate at four call sites.

