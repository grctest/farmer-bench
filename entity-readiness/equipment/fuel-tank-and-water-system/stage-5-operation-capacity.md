# Stage 5 — Operation and capacity

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| Refuel litres validated as positive safe integer | source-verified | `machinery-logistics.ts:195-197` | Executed — PASS |
| Burn debits 2-decimal litres, not strict integers | source-verified | `engine/machinery.ts#machineFuelBurnL:989-994`, `#fuelBurnAgainstReserve:925` | Executed — PARTIAL |
| 5 L reserve enforced on **machine** tanks | source-verified | `machinery.ts#FUEL_TANK_RESERVE_L:819`, `#fuelBurnAgainstReserve:912-932` | Effective — PASS (machine) |
| Delivery queues dated activation, does not mint litres | source-verified | `machinery-logistics.ts#scheduleFuelDelivery:531-610`; `machinery-system.ts#deliverDueFuel:536-609` | Executed — PASS |
| Double claim guarded by `inventoryLotId` + scheduled removal | source-verified | `machinery-system.ts:560-565`, `:597` | Effective — PASS |
| Yard capacity checked only at order time | source-verified | `machinery-logistics.ts:624`, `:343-356`; no recheck in `deliverDueFuel` | Effective — PARTIAL |
| Rejected operation leaves state unchanged | source-verified | handlers return original `state` on `VALIDATION_ERROR`/`TANK_FULL`/`TANK_CAPACITY`/`INSUFFICIENT_FUNDS` | Recoverable — PASS |
| Heated trough costs a fixed price, no energy/labour per use | source-verified | `water-operations.ts#installTroughHeater:217-249` (one-off `repairs` debit) | Effective — PARTIAL |
| Next-morning order on day 365 is due year 2 day 1 → outside horizon | source-verified (arithmetic) | `machinery-logistics.ts#nextMorning:497-503` vs `DAYS_PER_CROP_YEAR` | Repeatable — FAIL |

## Full trace

- **Public tool/action + exact schema.** `refuel` (`litres` safe integer > 0, `grade`, `source`, `machineId`); `manage_water` (`quantityL`, `mode`); `manage_water_ops` (`mode:'heat_trough'`, `herdId`).
- **Registration / availability predicate.** `refuel` order 73, `manage_water` order 81.2 (livestock domain, `available: state.livestock.length > 0`). `invokeTool` (`dispatcher.ts:798`) enforces budget, phase, validation and idempotency (`:775-793`, `:1169-1179`, `:1385`).
- **Handler.** `refuelToolEntry.invoke`; `orderYardFuel`; `scheduleFuelDelivery`; `consumeDiesel` (`:669-702`); `waterLivestock` fill (`:1243-1301`).
- **Engine mutation.** `machine.fuelTankL` via `refuelTank`/`fuelBurnAgainstReserve`; `herd.waterReserveL += quantityL`; `scheduled` fuel item; inventory lot at receipt.
- **Scheduler / Night caller.** `deliverDueFuel` called at start of every machinery tick (`machinery-system.ts:154`), morning gate `:538`. Work orders pause on `dry` set (`:276-288`) with reason `machine refuel — tank dry`.
- **Persisted state + invariants.** `MachineState.fuelTankL`/`fuelCapacityL` bounds `invariants-foundation.ts:315-321`. No invariant ties diesel inventory to `fuel_tank.capacity` or enforces a 5 L reserve at the yard.
- **Observation / alert.** `lowFuelReserveObservation` (`machinery.ts:889-905`) -> FUEL_RESERVE_LOW from `applyFuelColdNotice` path (`machinery-system.ts:921-948`); `get_machinery_status` publishes usable litres; `buildObservation.fuel` is phantom (`observe.ts:127-145`).
- **Ledger / NAV settlement.** `prepaid_expenses` debit at order; `inventory` debit and `prepaid_expenses` credit at receipt; `fuel_expense`/`inventory` at yard draw. No cash movement on water fill.
- **Evidence class.** `source-verified`; horizon arithmetic source-derived.

## Stage verdict

**Partially functional.** Queueing, reserve, idempotency and rollback are live. Failures: burn is fractional not integer; capacity is not rechecked on arrival; year-365 orders cannot be claimed inside a single 365-day horizon (`FTW-12`); water fill and heater operation lack real energy/labour cost (`FTW-02`, `FTW-13`).
