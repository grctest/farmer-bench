# Stage 6: Operation, capacity, buffers and refuel

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `start_work_order` / `activate_work_order`; `refuel` and `refuel_machine` in `src/farmbench/tools/registry/machinery-logistics.ts#machineryLogisticsToolEntries`. |
| Fuel constants | `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` 120, `#FUEL_DELIVERY_FEE_CENTS_PER_L` 15, `#FUEL_BULK_DISCOUNT_TIERS` 5% at 1000 L / 2% at 500 L (no stacking). |
| Reserve | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` 5; `#fuelBurnAgainstReserve` (`machinery.ts:1562-1582`) never draws below it and reports `dry`/`lowReserve`. |
| Pre-work gate | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`: `FUEL_EMPTY` when `fuelTankL <= 5` with `enablingTool: refuel` (`machine-capability.ts:290-305`). |
| Burn | `src/farmbench/engine/machinery.ts#machineFuelBurnL` plus `fuelRateLPerHour`, `terrainFuelUplift`, `machineWeightFuelUpliftPct`, `fuelQualityUpliftPct`; `workOrderFuelBurnL` in `machinery-system.ts:892`. |
| Dry-tank handling | `createMachinerySystem` pauses the order with reason `machine refuel — tank dry` (`machinery-system.ts:598-608`) after consuming usable fuel; it never completes a pass on an empty tank. |
| Rate scaling | `machineWorkRateFactor(condition)` and `slipForOperator(...)` scale productive hours (`scheduler/index.ts:1096-1105`); weather scales wear and fuel, not the area rate. |
| Hours accrual | `applyMachineWear` increments `engineHours` for the power unit and the picker (a null hours clock becomes the worked hours, `machinery.ts:317-318`). |
| Partial field | `advanceWorkOrder` derives `progressPct = doneAcres/order.acres*100` and `remainingDistanceKm` from covered work in both mask and permille paths (`work-orders.ts:1142-1186`, `1300-1315`). |
| Persisted state | `machine.fuelTankL`, `fuelGrade`, `fuelContaminationPct`; order `progressPct`, `remainingDistanceKm`, `coverageRuns`. |
| Observation / alert | `FUEL_RESERVE_LOW` alert code (`machinery.ts:1526`), low-reserve notices (`machinery-system.ts:2347`), `get_machinery_status` usable fuel. |
| Ledger / NAV | `fuelConsumptionPosting` debits `fuel` and credits `inventory` at the delivered price; yard deliveries post cash/inventory. |
| Evidence class | source-verified. |

## Assessment

The picker has no seed or grain buffer (`grain_tank_bu` null,
`fuel_capacity_l` null), so the only consumable that binds is the tractor's
diesel. The 5 L reserve is enforced twice: activation refuses a tank at or
below reserve, and the work draw consumes only usable litres. A dry tank pauses
the order instead of silently closing it. Delivered fuel pricing is exactly
120¢/L + 15¢/L delivery with the two published bulk tiers.

A partial pass stops at the persisted coverage boundary; `progressPct` and
`remainingAcres` are acreage-exact. The picker's own engine-hour and odometer
clocks accrue from worked hours even though it burns no fuel itself.

## Gaps

None.
