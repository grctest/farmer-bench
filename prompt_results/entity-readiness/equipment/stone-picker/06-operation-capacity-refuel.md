# 06 — Operation, capacity, buffers and refuel

Stage verdict: **Partially functional (source-verified)** — the diesel/refuel
chain and pass execution are live, but the order's acres/hour is frozen from
whatever was bound at creation (F-01).
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| No seed/grain buffer | stone picker has no grain tank (`grain_tank_bu: null`); diesel is the only consumable | catalog row; `machineCapabilityVerdict` only checks grain tank for harvest | source-verified |
| Diesel base | `DIESEL_PRICE_CENTS_PER_L = 120`, delivery `FUEL_DELIVERY_FEE_CENTS_PER_L = 15` | `src/farmbench/engine/fuel-pricing.ts` | source-verified |
| Bulk tiers | 500 L → 2%, 1000 L → 5%, no stacking | `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate` | source-verified |
| Delivered price | `fuelDeliveryCostCents` applies delivery + tier | `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` | source-verified |
| 5 L reserve | `FUEL_TANK_RESERVE_L = 5`; `fuelBurnAgainstReserve` draws only above reserve; preflight refuses under-reserve start | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`; activation pre-flight `FUEL_RESERVE_INSUFFICIENT` | source-verified |
| Picker tank | picker `fuel_capacity_l: null`; `refuel` on the picker returns `POWER_UNIT_REQUIRED` and names `refuel` | `src/farmbench/tools/registry/machinery-logistics.ts#refuel` | source-verified |
| Tractor tank | `utility_tractor_75` has `fuel_capacity_l: 70`, stamped full at purchase | catalog; `catalogFuelStamp` in `buy_machine` | source-verified |
| Burn math | `machineFuelBurnL(hours, rateLPerHour, calibrationUplift, terrainUplift, qualityUplift)`; tractor catalog 7 L/h; terrain uplift | `src/farmbench/engine/machinery.ts#machineFuelBurnL`; `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` | source-verified |
| Fuel charge | `postWorkOrderCosts` debits `fuel` and credits `cash` at `deliveredFuelPriceCentsPerL` | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | source-verified |
| On-board tank regime | tractor with `fuelTankL` draws from its tank instead of double-booking the expense | same; `machinery-system.ts` tank draw | source-verified |
| Condition scales rate | tractor condition scales rate via `machineWorkRateFactor`; picker condition does **not** (**F-02**) | scheduler rate lines | source-verified |
| Service clock gate | `machineServiceOverdue` (`machineHoursUntilService <= 0` or odometer ≥ 500 km) blocks activation with `DUE_SERVICE` | `src/farmbench/engine/machinery.ts#machineServiceOverdue` | source-verified |
| Weather scales | weather wear/fuel uplift per tick; `COLD_WEAR_MULTIPLIER` 4 in freeze | machinery system | source-verified |
| Partial field | progress is acres-exact; `advanceWorkOrder` clamps at 100%; coverage grid / zone commits persist | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` | source-verified |
| Dry tank pauses | `fuelBurnAgainstReserve` dry → machine frozen and order paused with `machine refuel — tank dry` | `src/farmbench/engine/machinery-system.ts` | source-verified |
| 3 ac/h | catalog `acres_per_hour: 3` used only when the picker row is discoverable at creation (**F-01**) | `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity` | source-verified |

## Trace

- **Tools**: `start_work_order` → `activate_work_order` (drives the pass); `refuel`
  (`order ~71`, `'M/A/E'`) for the tractor; `get_action_capacity` reads budget.
- **Handler**: `createOperationWorkOrder` computes `plan.areaRateAcH`
  (`planOperationCapacity`) and stamps it on the order.
- **Engine mutation**: `runScheduler` advances `progressPct` by
  `hours × areaRateAcH × machineWorkRateFactor(machine.condition) × (1 − slip)`;
  `postWorkOrderCosts` posts fuel + wear cash; machinery tick draws the tractor
  tank and applies wear.
- **Scheduler/Night**: `createSchedulerSystem` (Night + day phases) calls
  `runScheduler` then `postWorkOrderCosts`; `createMachinerySystem` draws the
  tank and pauses dry orders.
- **Persisted state**: `workOrders[].progressPct`, `areaRateAcH`, `lastProgressTick`,
  `lastProgressHours`; `machine.fuelTankL`, `fuelCapacityL`; `ledger`.
- **Observation/alert**: `lowFuelReserveObservation`; `FUEL_RESERVE_INSUFFICIENT`
  / `FUEL_EMPTY` on activation; `get_action_capacity` `governingConstraint`
  reports `fuel-buffer`.
- **Ledger/NAV**: fuel and repairs debits to cash; machine resale recomputed
  after wear.
- **Invariants**: cash reconciles from the ledger; fuel 0..capacity enforced by
  `assertStateInvariants`; progress bounded.

## Findings carried here

- **F-01 (High)** — a work order created with only `{operation:'stone_pick', fieldId}`
  gets the legacy 6 m/6 kph default ≈ 7.12 ac/h and is never recomputed when
  the picker is bound at activation. 3 ac/h is only reached if the picker is
  discoverable on `machineId`/`attachmentId` at creation.
- **F-06 (Low)** — `working_speed_kph` is null; the 3 ac/h is a catalog override,
  not a width/speed derivation.
