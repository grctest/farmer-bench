# Stage 6: Operation, capacity, buffers and refuel

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `start_work_order` / `activate_work_order`; `refuel`/`refuel_machine` (`machinery-logistics.ts`). |
| Fuel constants | `DIESEL_PRICE_CENTS_PER_L` 120, delivery 15¢/L, bulk tiers 5% at 1000 L / 2% at 500 L (`src/farmbench/engine/fuel-pricing.ts:15-23`). |
| Reserve | `FUEL_TANK_RESERVE_L` 5 (`machinery.ts:1461`); `#fuelBurnAgainstReserve` (`:1562-1582`); `FUEL_EMPTY` at activation (`machine-capability.ts:290-305`) and `FUEL_RESERVE_INSUFFICIENT` preflight (`registry-work-order-activation.ts:978-1020`). |
| Burn | `#machineFuelBurnL` (`:1621-1652`) plus terrain/weight/quality uplifts; `workOrderFuelBurnL` (`machinery-system.ts:892`). |
| Dry tank | Pause reason `machine refuel — tank dry` (`machinery-system.ts:598-608`); no wear or hours on the dry tick. |
| Rate scaling | `machineWorkRateFactor(condition)` × attachment condition × `(1 − slip)` at dispatch (`scheduler/index.ts:1096-1105`); weather moves wear/fuel, not the area rate. |
| Capacity | 6.1 m width from the catalog row reaches the order plan (`registry-work-orders.ts:950-995`). |
| Buffers | No seed/grain buffer on the weeder; diesel is the only consumable. |
| Partial field | `advanceWorkOrder` keeps acreage-exact `progressPct` and `remainingDistanceKm` (`work-orders.ts:1142-1186`, `1300-1315`). |
| Persisted state | `machine.fuelTankL`, `fuelGrade`, `fuelContaminationPct`; order coverage and `progressPct`. |
| Observation | `FUEL_RESERVE_LOW`, low-reserve notices, `get_machinery_status` usable fuel. |
| Ledger / NAV | `fuelConsumptionPosting` debits `fuel`, credits `inventory`; yard deliveries post cash/inventory. |
| Evidence class | source-verified. |

## Assessment

Diesel is priced at the published delivered rate with the two bulk tiers, the
reserve is enforced at activation and during work, and a dry tank pauses the
order rather than completing it. A partial field stops at the persisted
coverage boundary. The weeder's 6.1 m width is the catalog authority on this
path.

## Gaps

None.
