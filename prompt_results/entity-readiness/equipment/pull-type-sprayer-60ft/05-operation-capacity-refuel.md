# Stage 5: Operation, capacity, buffers and refuel

**Stage verdict: Partially functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `spray_field`, `configure_machine`, `order_input`, `refuel_machine`/fuel tools, `get_action_capacity` |
| Reachable | PASS | chemical inventory reservation queues short jobs with `order_input`; runnable tractor/operator auto-bind |
| Executed | PASS | `workOrderFuelBurnL`, `postWorkOrderCosts`, `applyMachineWear`, `applySprayWorkOrderCore` |
| Effective | PARTIAL | acres/chemical/operator-hours and tractor diesel are live; water buffer is validated but inert (SP16-BUFFER) |
| Observable and recoverable | PASS | `QUEUED`/`INSUFFICIENT_INVENTORY`, `fuel-buffer` governing constraint, machine status |
| Settled and durable | PASS | inventory credit / crop_protection debit, fuel/wear postings, post-invoke invariants |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `spray_field` (`field-work.ts`, line 370) takes `rateLPerAcre`, `waterVolumeLPerAc` (20–400), `acres`/zone scope, nozzle/pressure/boom; `configure_machine` charges attach time; `order_input` refills chemical.
- **Registration / availability:** single registration per tool; `get_action_capacity` reports the `fuel-buffer` governing constraint (`scheduler/capacity.ts#capacityTruthView`, lines 55).
- **Handler / engine:** `createSprayWorkOrder` (registry-work-orders.ts, 1951+) computes `requestedL = rateValue × acres`, sums matching `L` lots minus reservations, and on shortage returns `QUEUED` / `INSUFFICIENT_INVENTORY` / `missingL` / `enablingTool: 'order_input'` (2152–2179). `applySprayWorkOrderCore` debits the chemical lots at completion (crop-operations.ts, 910–942). `areaRateAcH` derives from the bound implement's catalog acres/h (`createOperationWorkOrder` echoes caller geometry as ignored); `machinePhysicsForOrder` converts to passes/distance/hours.
- **Attach/travel:** `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH` flow through `checkMachineConfigure` (machinery.ts, 959–974) into the order's hours/distance.
- **Refuel/fuel:** the sprayer catalog row has `fuel_capacity_l: null`, `fuel_l_per_hour: null`, `fuel_l_per_km: null` (equipment.json, 152–166). `workOrderFuelBurnL` (machinery-system.ts, 873–923) returns 0 for a machine with no fuel regime, so binding the sprayer directly creates no phantom diesel; a `spray` order binds the tractor (`progressed.machineId`), which has a fuel tank, so diesel is charged through `machineFuelBurnL` and `dieselQuoteCentsPerL` (catalog base 120¢/L fallback, shocks and macro coupling). `postWorkOrderCosts` (scheduler/index.ts, 2127+) posts `fuel`/`repairs`/`cash` or inventory once.
- **Scheduler/Night:** scheduler posts work-order fuel/wear; machinery Night pass adds weather-aware wear and calibration uplift.
- **Persistence/invariants:** order `areaRateAcH`, `effectData`, inventory lots, machine `fuelTankL`; invariants validate operation/effect coupling and money.
- **Observation:** `get_action_capacity` and `get_machine_status` disclose the fuel buffer and burn basis.
- **Settlement:** chemical value moves `crop_protection`/`inventory`; diesel moves `fuel`/`cash`.

## Entity-specific checks

- 18.3 m boom and 7 ac/h capacity govern acres covered and operator-hours; chemical volume = applied rate × acres; both are persisted.
- Chemical short supply queues instead of spraying nothing (specific code + refill tool). **Water volume is the open gap:** it is bounded/stamped but never debited and never queues (SP16-BUFFER).
- No phantom sprayer fuel; tractor diesel is charged through the single published quote.

## Findings

- SP16-BUFFER (Medium) — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
