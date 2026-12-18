# Stage 5 — Operation, capacity, buffers and refuel (`planter_8row`)

**Stage verdict: Fully functional.**

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | `plant_field` books a plant order; `order_input`/`buy_input` replenish seed; `activate_work_order`, `resume_work_order`; `get_action_capacity` publishes slots and governing constraint. | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` | source-verified |
| Reachable | Seed is required in inventory; shortfall leaves the order queued with `order_input` as the enabling tool. Capacity derived from hands and serviceable fleet; a short seed buffer does not mint a stand. | `src/farmbench/engine/scheduler/index.ts:1441–1478`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Executed | `createOperationWorkOrder` derives capacity from the bound implement's catalog row: for `planter_8row`, `acres_per_hour = 5` becomes `areaRateAcH`; width 6.1 m; caller `implementWidthM`/`speedKmh` are bounded and echoed in `ignoredArgs`. `runScheduler` advances only `productiveHours × areaRateAcH` and debits seed once when the order first binds. | `src/farmbench/tools/registry-work-orders.ts:625–717`; `src/farmbench/engine/scheduler/index.ts#runScheduler` (lines 1092–1133, 1441–1505); `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` | source-verified |
| Effective | Acres per phase follow the 5 ac/h rate, productivity factors (condition, slip, slip/stop rules) and remaining field hours; operator hours and seed inventory are debited. | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` | source-verified |
| Fuel seam | The planter is tractor-drawn (`fuel_capacity_l: null`, no `fuel_l_per_hour`). Burn is computed only for the power unit (`isPowerUnit`) via `machineFuelBurnL` with `fuelRateLPerHour` from the tractor catalog; `dieselQuoteCentsPerL` is the single price (catalog base 120¢/L fallback, shocks + macro); `machineFuelBurnL` has no second on-board tank for the implement. | `src/farmbench/engine/machinery-system.ts:377–408`; `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `#dieselQuoteCentsPerL`, `#defaultFuelCapacityL`, `#refuelTank`, `#FUEL_TANK_RESERVE_L`, `#YARD_TANK_CAPACITY_L` | source-verified |
| Travel/attach | `SWITCH_TRAVEL_KMH = 8` and `ATTACH_SWITCH_HOURS = 0.5` charged at bind/switch via `checkMachineConfigure`; road haul uses catalog working speed with explicit fallback. | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#SWITCH_TRAVEL_KMH`, `#travelSpeedKphFor`, `#FALLBACK_TRAVEL_SPEED_KMH` | source-verified |
| Observable | `SEED_INVENTORY_SHORTFALL` names `order_input`; fuel reserve notices (`FUEL_RESERVE_LOW`), `get_action_capacity` publishes governing constraint. | `src/farmbench/engine/scheduler/index.ts:1465–1474`; `src/farmbench/engine/machinery.ts#FUEL_RESERVE_LOW_ALERT_CODE` | source-verified |
| Settled | One seed expense posting (`seed` debit / `inventory` or `cash` credit) guarded by `seedSettled`; fuel/wear costs posted in `postWorkOrderCosts` and the machinery tick, not duplicated. | `src/farmbench/engine/scheduler/index.ts:1479–1495`; `#postWorkOrderCosts` (call site at 2570) | source-verified |
| Durable | Seed state, work orders, fuel and hours persisted; invariants check inventory bounds and cash/ledger parity. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| 5 ac/h and 6.1 m govern acres/day | `registry-work-orders.ts:696–707`, `equipment.json` | committed-artifact + source-verified | Pass |
| Seed debited once; short buffer queues with actionable tool | `scheduler/index.ts:1441–1478` | source-verified | Pass |
| Operator hours debited; rate-limited acres | `scheduler/index.ts#runScheduler` | source-verified | Pass |
| No phantom planter fuel tank; diesel charged through tractor | `machinery-system.ts:377–408`, `machinery.ts#machineFuelBurnL` | source-verified | Pass |
| Travel 8 kph / attach 0.5 h charged | `machinery.ts#checkMachineConfigure`, `#SWITCH_TRAVEL_KMH` | source-verified | Pass |

## Stage findings

- None open in this stage. `machineWorkRateFactor` does reduce real acres (via the power unit); the implement-condition nuance is PL8-IMPL-WEIGHT-RATE (stage 6).

Runtime behavior not re-probed.
