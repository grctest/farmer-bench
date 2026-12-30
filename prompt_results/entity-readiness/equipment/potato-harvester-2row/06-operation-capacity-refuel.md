# 6. Operation, capacity, buffers and refuel

## Scope

The tankless trailed lifter's fuel path (via its tractor), bulk diesel pricing, the 5 L reserve, condition/service/weather scaling of the 2 ac/h rate, partial-field boundary behaviour, and the root-store buffer.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| No onboard tank on the lifter | `equipment.json` `fuel_capacity_l: null`; `catalogFuelStamp` (`registry/machinery.ts` 199) returns `{}`; `fuelCapacityFor` (`machinery-system.ts` 899) → null; test PH2-011 committed | source-verified + committed-artifact | Pass |
| Fuel drawn from the bound tractor | `isPowerUnit = boundId === machine.machineId`; tractor `fuel_l_per_hour: 14`; `workOrderFuelBurnL` (`machinery-system.ts` 925) → `machineFuelBurnL` (`machinery.ts` 1627) | source-verified | Pass when the tractor is the order machine and the lifter is its attachment (the only binding that passes the 150 hp + self-power gate) |
| Tankless-lifter burn returns 0 | `workOrderFuelBurnL` early return when `fuel_capacity_l == null && fuel_l_per_hour == null && machine.fuelTankL === undefined` | source-verified | Consistent — fuel belongs to the tractor, not the implement |
| Diesel 120¢/L + 15¢ delivery, bulk 2 %/500 L, 5 %/1000 L | `DIESEL_PRICE_CENTS_PER_L = 120`, `FUEL_DELIVERY_FEE_CENTS_PER_L = 15`, `FUEL_BULK_DISCOUNT_TIERS` (`src/farmbench/engine/fuel-pricing.ts` 16–24) | source-verified | Pass |
| 5 L reserve enforced | `FUEL_TANK_RESERVE_L = 5` (`machinery.ts` 1475); `fuelBurnAgainstReserve` (1568) | source-verified | Pass — usable litres = tank − 5 |
| Empty tank pauses with refuel path | `machineCapabilityVerdict` `FUEL_EMPTY` with `enablingTool: refuel`; `createMachinerySystem` pauses active order `'machine refuel — tank dry'` (`machinery-system.ts` 640) | source-verified | Pass — no silent completion |
| Condition scales the 2 ac/h rate | `machineWorkRateFactor` × `productiveHours` (`scheduler/index.ts` 1126) | source-verified | Pass |
| Weather scales the rate | `slipForOperator` shaves productive hours for fatigue/sleep/stress; weather wear ×2.5/×1.6 (wear, not rate) | source-verified | Partial — weather drives wear/fuel, not directly the acre rate; operator slip does |
| `machineHoursUntilService` scales the rate | not consulted in the dispatch rate path; it is a `DUE_SERVICE` hard gate (`machineCapabilityVerdict` 274) | source-verified | **Not modelled as a rate factor** (HARV-05) |
| Partial field stops at stored boundary | `advanceWorkOrder` caps at `acres`; `isOrderCoverageComplete` closes the order at the covered boundary (`scheduler/work-orders.ts`) | source-verified | Pass |
| Root store capacity gates acceptance | `store_root_crop` (`storage.ts` 3056) uses `rootOccupancyCwt` (410) and `storageCapacityAvailable` (925) → `CAPACITY_EXCEEDED` with `enablingTool: build_root_storage`; auto-builds a root store when unnamed and cash suffices | source-verified | Pass **after** lifting, not at lifting |
| Full store blocks lifting | `applyHarvestCompletion` `BIN_FULL` preflight only computes `expectedLotBushels` for `bu`/oilseed; potato `cwt` → null | source-verified | **Fail** (HARV-02) |

## End-to-end trace

- **Public tool/action**: `harvest_field`/`create_harvest_work_order`, `activate_work_order`, `refuel`, `store_root_crop`, `get_machinery_status`, `get_action_capacity`.
- **Schema**: `refuel` takes `machineId`, `litres` (bounded by capacity); `store_root_crop` takes `lotId`, optional `structureId`, `temperatureC`, `relativeHumidityPct`, `clampHoldDays`.
- **Handler → engine**: `store_root_crop` resolves the root structure, checks `occupiedCwt + lotCwt > capacityCwt`, then stamps `storageStructureId`; harvest completion (`crop-completion-harvest.ts`) books the cwt lot `L-<orderId>` into `state.inventory`.
- **Scheduler/Night caller**: `runScheduler` advances progress using `areaRateAcH` and `machineWorkRateFactor`; `createMachinerySystem` draws tank fuel with `fuelBurnAgainstReserve` and pauses dry orders; Night `settleRootStorage`/storage pass decays stored lots.
- **Persisted state**: `workOrder.areaRateAcH` (2), `workOrder.progressPct`, `machine.fuelTankL`, `inventory[].storageStructureId`, `inventory[].storageQuality`.
- **Observation/alert**: `get_machinery_status` fuel/`hoursUntilService`; `get_storage_status`/`store_root_crop` capacity shortfall; `FUEL_EMPTY`/`MACHINE_REFUEL`; `CAPACITY_EXCEEDED` with `capacityShortfallCwt`.
- **Ledger/NAV**: fuel debit at the progressed tick; no root-store cost when reusing existing capacity; build cost when auto-creating.
- **Invariants**: `assertStateInvariants` validates inventory/structure state.

## Verdict

**Partially functional**. The fuel, rate-scaling, reserve and dry-tank queue paths are wired; the root-store buffer is real but is enforced only by `store_root_crop`, not by the lift, so a full root store does not block lifting (HARV-02). `machineHoursUntilService` is a gate, not a rate factor (HARV-05).
