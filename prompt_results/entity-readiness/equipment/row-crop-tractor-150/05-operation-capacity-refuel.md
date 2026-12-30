# 5. Operation, capacity, buffers and refuelling

## Scope

14 L/h burn from the 250 L tank, yard-tank refuel, diesel quote components, bulk tiers, pump premium, mid-job outage and caller-proof integers.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Burn rate | work order progress | — | `machineFuelBurnL` | `hours × 14 × (1 + uplifts)`; catalog `fuel_l_per_hour: 14` | `fuelBurnAgainstReserve` | `fuelTankL` (250 L capacity) | `lowFuelReserveObservation` → `FUEL_RESERVE_LOW` | inventory already priced at refuel | `engine/machinery.ts#machineFuelBurnL` | source-verified |
| Yard draw | `refuel` | order 73, `M/A/E` | handler | consumes FIFO diesel lots; shortfall schedules next-morning delivery | `applyDeliveryNotices` | `inventory`, `scheduled fuel_delivery` | `yardDrawnL`, `delivery` | `fuel_expense` debit / `inventory` credit; delivery debits `prepaid_expenses` | `tools/registry/machinery-logistics.ts#refuelToolEntry` | source-verified |
| Yard capacity | `refuel` | `M/A/E` | handler | rejects if stock + inbound + shortfall > `YARD_TANK_CAPACITY_L` (2000) | — | `TANK_CAPACITY` | — | — | `YARD_TANK_CAPACITY_L` | source-verified |
| Machine reserve | work order / `refuel` | — | `fuelBurnAgainstReserve` | never burns below `FUEL_TANK_RESERVE_L` (5); dry stalls order | dry pause + `FUEL_RESERVE_LOW` notice | `fuelTankL` persisted | low-reserve readout + `refuel` enabling | — | `FUEL_TANK_RESERVE_L`, `lowFuelReserveObservation` | source-verified |
| Diesel quote | `refuel`, `place_input_order` | — | `dieselQuoteCentsPerL` | catalog base else 120¢/L fallback; supply-shock multiplier; `macroAdjustedUnitPriceCents` | — | no caller price accepted | `effectiveCentsPerL` | — | `engine/machinery.ts#dieselQuoteCentsPerL` | source-verified |
| Delivery price | `refuel` yard | — | `fuelDeliveryCostCents` | base (floored at 120) + 15¢/L; bulk 2% ≥ 500 L, 5% ≥ 1000 L | — | delivery record | `quotedDeliveryCents` | prepaid debit | `engine/fuel-pricing.ts#fuelDeliveryCostCents` | source-verified |
| Elevator pump | `refuel {source:'pump'}` | `M/A/E` | handler | `fill × (quote + 20)`; winter grade clears `coldStartRiskPct` | — | `winterDiesel` stamped | `grade` | `fuel_expense` debit / cash credit | `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` | source-verified |
| Caller-proof | `refuel` | — | handler | `litres` must be positive safe integer; `grade` label echoed in `ignoredArgs`; price engine-derived | — | — | `ignoredArgs` | integer cents | `refuelToolEntry` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| 14 L/h burn, 250 L tank, 5 L machine reserve | source-verified | `machineFuelBurnL`, `FUEL_TANK_RESERVE_L`, catalog `fuel_l_per_hour`/`fuel_capacity_l` |
| Yard tank 2000 L cap; draw + next-morning delivery | source-verified | `YARD_TANK_CAPACITY_L`, refuel handler |
| Diesel quote with 120¢ fallback, shock, macro | source-verified | `dieselQuoteCentsPerL` |
| 15¢/L delivery and 2%/5% bulk tiers | source-verified | `fuel-pricing.ts` |
| Pump +20¢/L | source-verified | `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` |
| Outage gates work with actionable refuel | source-verified | `fuelBurnAgainstReserve` dry + notice |

## Stage verdict

**Fully functional** (source-verified), with the wording caveat F-05: the 5 L reserve is the machine tank pickup floor, not the yard tank.
