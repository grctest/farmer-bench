# Stage 5 — Work gating

Persona step: decide whether a work order binds and runs with an empty tank or the scheduler pauses it until refuel.

## Source-verified

`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict:252-267` returns `{ok:false, code:'FUEL_EMPTY', data:{fuelTankL, reserveL, enablingTool:'refuel'}}` when `machine.fuelTankL !== undefined && machine.fuelTankL <= FUEL_TANK_RESERVE_L`; `FUEL_REQUIRED` covers mulch/terminate without a tank (268–282). Live callers: `scheduler/index.ts:894,1044,1378` and `tools/registry-work-order-activation.ts:902`, so both dispatch and explicit activation enforce the gate.

On the tick path, `machinery-system.ts#createMachinerySystem:466-477` pauses an active order with reason `machine refuel — tank dry` when `dry.has(order.machineId)`. Resume gates are re-evaluated by `resumeWeatherPausedOrders` (`scheduler/index.ts:1328`), which consults the same capability verdict.

## What works / what is broken

- **Works**: a dry tank cannot bind or continue a fuel-dependent order; the refusal names `refuel` as the enabling tool; a dry mid-order pass is paused rather than silently completed.
- **Broken / missing**: `get_work_order_resume` (`tools/registry/scheduler.ts:1056`) returns `{allowed, action, workOrderId}` without tank/reserve data, so the agent must query `get_machinery_status` to learn why a dry order is paused. `get_machinery_status` itself was probe-verified.
- **Fix**: include `reason`, `fuelTankL`, `reserveL` and `enablingTool:'refuel'` in `get_work_order_resume.data` when the order's pause reason is `machine refuel — tank dry`; derive from `machineCapabilityVerdict` so the gate and its explanation share one authority.
