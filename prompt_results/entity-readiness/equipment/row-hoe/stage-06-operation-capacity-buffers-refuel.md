# Stage 6: Operation, capacity, buffers and refuel

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `start_work_order` / `activate_work_order`; `refuel`/`refuel_machine` (`machinery-logistics.ts`). |
| Fuel constants | 120¢/L base, 15¢/L delivery, 5% at 1000 L / 2% at 500 L (`src/farmbench/engine/fuel-pricing.ts:15-23`). |
| Reserve | `FUEL_TANK_RESERVE_L` 5 (`machinery.ts:1461`); `FUEL_EMPTY` at activation; `FUEL_RESERVE_INSUFFICIENT` preflight; `#fuelBurnAgainstReserve` during work. |
| Burn | `#machineFuelBurnL` + terrain/weight/quality uplifts; `workOrderFuelBurnL` (`machinery-system.ts:892`). |
| Dry tank | Pause `machine refuel — tank dry` (`machinery-system.ts:598-608`); no wear/hours on the dry tick. |
| Rate scaling | `machineWorkRateFactor` × attachment condition × `(1 − slip)` at dispatch (`scheduler/index.ts:1096-1105`). |
| Capacity | 6.1 m width from the catalog reaches the order plan (`registry-work-orders.ts:950-995`). |
| Buffers | None on the hoe; diesel is the only consumable. |
| Partial field | Acreage-exact `progressPct` / `remainingDistanceKm` (`work-orders.ts:1142-1186`, `1300-1315`). |
| Persisted state | `machine.fuelTankL`, `fuelGrade`, `fuelContaminationPct`; order coverage/progress. |
| Observation | `FUEL_RESERVE_LOW`, low-reserve notices, status usable fuel. |
| Ledger / NAV | `fuelConsumptionPosting` debits `fuel`, credits `inventory`. |
| Evidence class | source-verified. |

## Assessment

Diesel pricing, the reserve floor, the dry-tank pause and the partial-field
boundary are all real. The hoe's 6.1 m width is the capacity authority.

## Gaps

None.
