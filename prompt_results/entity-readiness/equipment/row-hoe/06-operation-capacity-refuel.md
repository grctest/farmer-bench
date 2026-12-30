# 6. Operation, capacity, buffers and refuel

## Scope anchor

The row hoe has no seed/grain buffer, so diesel governs through the 75 hp tractor:
120¢/L + 15¢ delivery, bulk 2 % at 500 L and 5 % at 1000 L, and a 5 L reserve
enforced by `machineFuelBurnL` before the order starts. Condition,
`machineHoursUntilService` and weather scale the 6.1 m capacity; a partial field
stops at the stored boundary; an empty tank queues refuel rather than completing.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Fuel price | `engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` = 120, `#FUEL_DELIVERY_FEE_CENTS_PER_L` = 15; `machinery.ts#dieselQuoteCentsPerL` | Catalog diesel base (120 fallback) → supply-shock multiplier → macro coupling; `deliveredFuelPriceCentsPerL` adds 15¢/L and applies the bulk tier. | source-verified |
| Bulk tiers | `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (line 13), `#fuelBulkDiscountRate` (27) | 500 L → 2 %, 1000 L → 5 %, no stacking (first matching tier). | source-verified |
| Reserve floor | `machinery.ts#FUEL_TANK_RESERVE_L` = 5; `#fuelBurnAgainstReserve` (line 1568) | Burn is clamped to `usable = tank − 5 L`; a dry result breaks down the pass and never drains below 5 L. | source-verified |
| Fuel burn formula | `machinery.ts#machineFuelBurnL` (line 1627); `createMachinerySystem` (line 389-424) | `hours × rateLPerHour × (1 + calibrationUplift + terrainUplift + qualityUplift)`, rounded to 0.01 L; the tractor's `fuel_l_per_hour` = 7 is the rate. | source-verified |
| Pre-start fuel gate | activation `FUEL_RESERVE_INSUFFICIENT` (line 1085); `machine-capability.ts` lines 293-330 | Activation projects burn vs `usableL` and returns `FUEL_RESERVE_INSUFFICIENT` (`enablingTool: refuel`); a tank at ≤5 L is `FUEL_EMPTY`; dry on a tick pauses the order (`machine refuel — tank dry`). | source-verified |
| Refuel sizing | `tools/registry/machinery-logistics.ts#refuel` (line 771) | Refuels the tractor to capacity (70 L for the 75 hp unit) from the 2,000 L yard tank or the elevator pump (+20¢/L premium), settling the grade from persisted lots. | source-verified |
| Capacity scaling | `tools/registry-work-orders.ts#planOperationCapacity` / `engine/physics.ts#planOperation`; scheduler `createSchedulerSystem` (line 1124) | `areaRateAcH` from 6.1 m × 6 kph × 0.8; productive hours multiplied by `machineWorkRateFactor(tractor)` × `machineWorkRateFactor(hoe)` × (1 − slip); weather terrain uplift raises fuel (not rate). | source-verified |
| Partial-field boundary | `scheduler/index.ts` `advanceWorkOrder` + `ZONE_COMMITTABLE_OPS` | `weed` is in `ZONE_COMMITTABLE_OPS`; work stops at the zone/field boundary and commit bits make re-entry idempotent. | source-verified |
| Low-reserve alert | `machinery.ts#lowFuelReserveObservation`; `machinery-system.ts` `applyFuelReserveNotices`; `FUEL_RESERVE_LOW` | Notice `FUEL_RESERVE_LOW` is posted once at reserve and points at `refuel`; `get_machinery_status` publishes `usableFuelL`/`lowFuelReserve`. | source-verified |

## End-to-end trace

`refuel(machineId, litres)` posts fuel and stamps `fuelTankL` → activation
projects burn against `usableL` (→ `FUEL_RESERVE_INSUFFICIENT`) → scheduler
advances at `areaRateAcH × machineWorkRateFactor` → Night draws
`machineFuelBurnL` via `fuelBurnAgainstReserve`, pauses with `machine refuel —
tank dry` when exhausted → `applyFuelReserveNotices` posts `FUEL_RESERVE_LOW`.

## Verdict

**Fully functional (source-verified)** for capacity, diesel pricing, reserve
enforcement and refuel recovery. Note: the hoe itself is tankless
(`fuel_capacity_l: null`); fuel is charged on the tractor that pulls it.

