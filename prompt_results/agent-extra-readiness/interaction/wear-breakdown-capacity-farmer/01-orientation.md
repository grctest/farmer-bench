# Stage 1 - Orientation

Prompt stage 1: do `get_machinery_status` and `get_action_capacity` show
condition, hours, `outOfService`, and fleet-derived slots?

## What works

`get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:655-810`)
publishes per machine: condition, engine hours, `outOfService`, maintenance
status and hours until service, odometer, lease flag/expiry, fuel/cold regime
state, `laidUp` with its year and day (`791-793`), and `sprayerLayUp`
(`794`). The description covers the same surface (`659-660`).

`get_action_capacity` (`tools/registry/scheduler.ts:192-300`) derives slots from
`capacityResourcesForState` and reports `machines`, `boundMachines`,
`schedulableMachines`, crew hours after reserves, trucks and per-order pause
forecasts (`253-300`).

Observation and alerts agree with those reads:

- machinery block in the observation (`engine/observe-views.ts:2257-2270`,
  `4510-4520`);
- unified asset watch (`projectAssetWatch`, `observe-views.ts:2075-2130`) marks
  machines `blocked`/`degraded`/`ok` from `outOfService`, `machineGrounded`,
  condition and `machineWorkRateFactor`, with `repair_machine` as the enabling
  tool;
- cold-exposure and lay-up alerts with the same enabling tool
  (`observe-alerts.ts:1557`, `3816-3820`);
- repair status in `get_machinery_status` includes `readyTick`
  (`machinery.ts:736`).

## What is broken or missing

- **WB-01 - the slot count can be phantom.** `get_action_capacity` passes
  `DEFAULT_CAPACITY_RESOURCES` as the fallback base
  (`tools/registry/scheduler.ts:199-203`), and `capacityResourcesForState`
  uses `base.machines` when `state.machinery.machines.length === 0`
  (`capacity.ts:410-413`, default `machines: 1` at `86-90`). With an empty
  fleet the tool reports `machines: 1, schedulableMachines: 1` although no
  machine exists - contradicting the "never a phantom-slot floor" comments
  (`capacity.ts:144-151`, `405-416`). Dispatch still refuses because it needs a
  real capable machine, so only the readout lies.
- **No per-machine slot attribution in the capacity tool.** The tool reports
  aggregate counts; the agent must cross-read `get_machinery_status` to learn
  which machine is grounded, laid up or out of service. `capacityTruthView`
  explains a single order's governing constraint but the capacity tool does not
  use it for the fleet.

## Fix

- When a state is supplied, derive machine slots strictly from the fleet:
  `machines: serviceable.length - grounded` and only fall back to `base` for a
  state-less caller (WB-01).
- Add a `machinesByStatus: { ok, degraded, grounded, outOfService, laidUp, undelivered }`
  breakdown to `get_action_capacity`, derived from the same fleet filter, so
  the agent can see which slot it lost without a second call.
