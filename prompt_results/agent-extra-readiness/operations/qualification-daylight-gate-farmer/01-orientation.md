# Orientation — operator readiness before binding

**Audit lens:** qualification daylight gate farmer  
**Stage verdict:** Partial: booleans present, reasons absent  
**Evidence:** source-verified, runtime-probed

## What the design promises

`lat.md/scheduler.md#Scheduling loop:41-45` and `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters:79-85` promise that the agent can see qualification, authority, fatigue and daylight before binding. `lat.md/environmental-systems.md#Worker safety:31-37` adds certification gates.

## What I checked against current source

- `workOrderGateView` (`observe-views.ts:1321-1365`) returns `operatorQualified`, `operatorFatigue`, `daylightLegal`, `automation`, `machineServiceDue` on each work order (source-verified).
- The view is reached from `buildObservation` and `get_work_orders`; no reason code or usable daylight hours are published (source-verified).
- A fixed-seed no-op year (`--seed 1`) completes 1460 steps but offers no gated work orders in which to orient (runtime-probed).

## Verdict

Partial: booleans present, reasons absent.

## Related findings

F1, F2, F3
