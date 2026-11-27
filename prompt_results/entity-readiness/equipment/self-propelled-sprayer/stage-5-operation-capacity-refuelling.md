# Stage 5 — Operation, capacity and refuelling — Self-propelled sprayer (`sprayer_self_propelled`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 12 L/h burn and 400 L tank | `catalog/data/equipment.json#sprayer_self_propelled` |
| source-verified: 5 L reserve and tank helper | `engine/machinery.ts#FUEL_TANK_RESERVE_L:1120, #refuelTank:495` |
| source-verified: 120¢/L + 15¢/L, bulk 2%/5% | `engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L:10, #FUEL_DELIVERY_FEE_CENTS_PER_L:12, #FUEL_BULK_DISCOUNT_TIERS:4` |
| source-verified: catalog/shock/macro quote and elevator 20¢/L | `engine/machinery.ts#dieselQuoteCentsPerL:1152, #ELEVATOR_PUMP_PREMIUM_CENTS_PER_L:1118` |
| source-verified: refuel tool once | `tools/registry/machinery-logistics.ts#refuelToolEntry:484` |

## Full implementation trace

**Public tool/action.** `refuel` (`machinery-logistics.ts#refuelToolEntry:484`), `order_yard_fuel` path (:535), `unload_grain` where applicable.

**Schema/registration.** One refuel entry; closed schema admits `machineId`/`machine_id`, litres, grade and `dry_run`.

**Availability.** Yard-tank stock, cash, grade and machine identity gates are handler-side; price is never taken from the caller.

**Engine mutation.** Burn is `machineFuelBurnL(hours, 12)` with uplift; `fuelBurnAgainstReserve` enforces the 5 L reserve and `refuelTank` caps at 400 L. `dieselQuoteCentsPerL` derives base from catalog with shock/macro adjustment; delivery adds 15¢/L, bulk 2%/5% at 500/1000 L, elevator pumping +20¢/L.

**Scheduler/Night.** Tank-dry orders pause with `MACHINE_REFUELED`/`refuel` enabling tool; next-morning yard deliveries are handled in `orderYardFuel`.

**Observation.** `FUEL_RESERVE_LOW` and `FUEL_GELLING_RISK` notices name `refuel`; status publishes tank litres and grade.

**Ledger/NAV/invariants.** Fuel purchases post cash↔fuel_expense once; tank bounded by capacity invariant.

## Conclusion

Capacity, reserve, integer litres/cents and state-derived pricing are live. Fully functional; see citation-drift finding F-EQ-01.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
