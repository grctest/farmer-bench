# Stage 6 — Operation, capacity, buffers and refuel

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

The roller has no seed/grain buffer; diesel is the consumable. Pricing (120¢/L + 15¢ delivery, 2% @500 L, 5% @1000 L), the 5 L reserve, work-rate degradation, partial-field boundaries and dry-tank pausing are live. The defect is that `refuel` manufactures a tank for a catalog-null-capacity implement, fabricating a fuel/cold regime on the roller (R-08).

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| Diesel 120 + 15, tiers 2%/5%, reserve 5 L | source-verified | `src/farmbench/engine/fuel-pricing.ts:4-12`; `src/farmbench/engine/machinery.ts:819,912-932` | Effective |
| Bulk tiers applied to `refuel` and work-order burn | source-verified | `machinery.ts:797-808`; `src/farmbench/engine/scheduler/index.ts:1203-1229`; `src/farmbench/tools/registry/machinery-logistics.ts:358,506-526` | Effective |
| `machineWorkRateFactor` + condition drive ac/h and hours | source-verified | `scheduler/index.ts:598-620`; `machinery.ts:214-221` | Effective |
| Partial fields stop at stored capacity boundary | source-verified | `src/farmbench/engine/scheduler/work-orders.ts:832-1099`; `scheduler/index.ts:621-665` | Effective |
| Dry tank queues refuel, not silent completion | source-verified | `src/farmbench/engine/machinery-system.ts:253-288` | Recoverable |
| `refuel` manufactures 100 L tank for null-capacity roller | source-verified | `machinery-logistics.ts:240-243`; `src/farmbench/engine/machinery-system.ts:400-413` | Effective (R-08) |

## Full trace

- **Public tool / action + exact schema:** `refuel` (domain `machinery`, action `refuel`, phase `M/A/E`, generated schema with `machineId`, `litres` (safe integer > 0), `source` (yard|pump), `grade` (summer|winter), `dry_run`); `get_action_capacity`; `schedule_maintenance`.
- **Registration / availability predicate:** `refuelToolEntry` `machinery-logistics.ts:182`; no availability predicate; dry-run wrapped via `DRY_RUN_DOMAINS`.
- **Handler:** `refuel.invoke` `machinery-logistics.ts:191-468`; `orderYardFuel` / `scheduleFuelDelivery` helpers in same file.
- **Engine mutation:** `consumeDiesel` debits inventory `machinery-logistics.ts:369-372`; stamps `fuelTankL`/`fuelCapacityL`/`winterDiesel` `machinery-logistics.ts:377-394`; `fuelBurnAgainstReserve` draws above 5 L `machinery.ts:912-932`; `machineFuelBurnL` `machinery.ts:971`.
- **Scheduler / Night caller:** `postWorkOrderCosts` `scheduler/index.ts:1212`; `createMachinerySystem.run` tank draw `machinery-system.ts:192-258`; `deliverDueFuel` `machinery-system.ts:536-612`.
- **Persisted state + invariants:** `machine.fuelTankL`, `fuelCapacityL`, `winterDiesel`, `lowReserve`; `FUEL_RESERVE_LOW_ALERT_CODE` `machinery.ts:877`; cash/ledger equality `invariants.ts:89`.
- **Observation / alert:** `lowFuelReserveObservation` `machinery.ts:889`; `applyFuelReserveNotices` `machinery-system.ts:923-953`; `get_machinery_status` `usableFuelL`/`lowFuelReserve` `machinery.ts:265-275`.
- **Ledger / NAV settlement:** pump path posts `fuel_expense` debit / `cash` credit `machinery-logistics.ts:274-290`; yard path posts `fuel_expense`/`inventory` `machinery-logistics.ts:399-416`; work-order burn posts `fuel` debit + `cash` credit `scheduler/index.ts:1232-1253`.
- **Exact source symbols:** `machineFuelBurnL` `machinery.ts:971`; `fuelBurnAgainstReserve` `machinery.ts:912`; `FUEL_TANK_RESERVE_L` `machinery.ts:819`; `fuelBulkDiscountRate` `fuel-pricing.ts:15`; `refuel` `machinery-logistics.ts:185`; `fuelCapacityFor` `machinery-system.ts:407`.

## Result

Fuel math and recovery are live. The roller-specific gap is R-08 (Medium): a null-capacity implement is pulled into the fuel regime by a kind-agnostic fallback, contradicting the engine's explicit `fuelCapacityFor` contract.
