# 5. Operation, capacity, buffers and refuelling

## Scope

Travel/burn (30 kph; 7 L/h; 70 L tank), `refuel` from the 2,000 L yard tank with a 5 L reserve, `dieselQuoteCentsPerL`, `fuelDeliveryCostCents` (15¢/L, 2% at 500 L, 5% at 1,000 L), the elevator pump (+20¢/L), mid-job fuel outage gating and integer litres/cents with no caller-controlled price.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| 7 L/h burn from a 70 L tank | `equipment.json` `fuel_l_per_hour:7`, `fuel_capacity_l:70`; `machinery.ts#machineFuelBurnL` (1627); `machinery-system.ts#fuelRateLPerHour` | source-verified | Pass |
| 5 L reserve floor | `machinery.ts#FUEL_TANK_RESERVE_L=5`; `fuelBurnAgainstReserve`; `machineCapabilityVerdict` `FUEL_EMPTY` | source-verified | Pass |
| Yard tank 2,000 L | `machinery.ts#YARD_TANK_CAPACITY_L=2000`; `refuel` reads inventory `diesel` lots (`yardDieselLitres`) | source-verified | Pass |
| 30 kph travel actually drives operation time | `machinery.ts#travelSpeedKphFor`; only `configure_machine` switch distance uses it; field work uses implement speed; `roadHaulBurnL` requires `fuel_l_per_km` (null for tractor) | source-verified | **Deviation (F-UT75-02)** |
| Diesel quote = catalog base (120¢ fallback) + shock + macro | `machinery.ts#dieselQuoteCentsPerL` (1499) → `macroAdjustedUnitPriceCents` | source-verified | Pass |
| Delivery = +15¢/L, 2% at 500 L, 5% at 1,000 L, no stacking | `fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents` | source-verified | Pass (but base floored at 120 — F-UT75-05) |
| Elevator pump +20¢/L | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L=20`; `refuel` `source: 'pump'` | source-verified | Pass |
| Mid-job fuel outage gates work with actionable refuel path | `machinery-system.ts` `fuelDraw.dry` pauses the order (`machine refuel — tank dry`); `machineCapabilityVerdict` returns `FUEL_EMPTY` with `enablingTool: 'refuel'`; `observe-views.ts` paused-row alert names `refuel` then `activate_work_order` | source-verified | Pass |
| Litres/cents integers, no caller price | `refuel` requires `Number.isSafeInteger(litres) > 0`; costs computed from `dieselQuoteCentsPerL`; `grade` caller label is echoed in `ignoredArgs` and the lot's persisted grade wins | source-verified | Pass |
| Yard draws FIFO and schedules a shortfall delivery | `refuel` `consumeDiesel`, `scheduleFuelDelivery`, `pendingFuelLitres`; capacity check `TANK_CAPACITY` | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `refuel` (order 73, M/A/E). Generated closed schema; handler reads `machineId`/`machine_id` (empty → yard delivery), `litres` (integer), `source` (`'yard'`/`'pump'`), optional `grade` (`summer`/`winter`, echoed). |
| Registration / availability | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, spread into `machineryToolEntries`; phase-admitted M/A/E. |
| Handler | Validates litres and source; `dieselQuoteCentsPerL` shared quote; pump path debits `fuel_expense`/`cash`; yard path draws inventory FIFO (book value to `fuel_expense`/`inventory`), schedules delivery for any shortfall, rejects `POWER_UNIT_REQUIRED` for tankless implements, `TANK_FULL`, `INSUFFICIENT_FUNDS`, `TANK_CAPACITY`, `FUEL_CONTAMINATED`/`FUEL_GRADE_MISMATCH`, and `VALIDATION_ERROR` for an ungraded diesel lot. |
| Engine mutation | `machine.fuelTankL` (capped at `fuelCapacityL`), `machine.fuelCapacityL`, `machine.winterDiesel` (only when every drawn litre is winter), `coldStartRiskPct` cleared on winter fill; inventory diesel lot quantity/value; `scheduled` fuel delivery row. |
| Scheduler / Night caller | `machinery-system.ts#createMachinerySystem` burns fuel each tick (`fuelBurnAgainstReserve`), `deliverDueFuel` (line 1198) delivers next-morning fuel, `applyFuelReserveNotices` and `applyFuelColdNotice` publish notices. |
| Persisted state & invariants | `machine.fuelTankL` 0..capacity, `machine.winterDiesel`, inventory `diesel` lots, `scheduled` `fuel_delivery`; invariants bound non-negative money/quantities and unique ids. |
| Observation / alert | `get_machinery_status` `fuelTankL`, `fuelCapacityL`, `fuelReserveL`, `usableFuelL`, `lowFuelReserve`, `winterDiesel`; `get_observation` fuel reserve rows; `FUEL_RESERVE_LOW` and cold-start notices map to `refuel`; `fuel` block in observation. |
| Ledger / NAV settlement | One balanced posting per refuel: pump `fuel_expense` debit / `cash` credit; yard `fuel_expense` debit / `inventory` credit; delivery (shortfall) `fuel_expense` debit / `cash` credit (once-keyed). NAV reflects inventory decrease and cash.
| Exact source symbol(s) | `engine/machinery.ts#dieselQuoteCentsPerL`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#lowFuelReserveObservation`, `#FUEL_TANK_RESERVE_L`, `#YARD_TANK_CAPACITY_L`, `#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`; `engine/fuel-pricing.ts#fuelDeliveryCostCents`, `#fuelBulkDiscountRate`; `tools/registry/machinery-logistics.ts#refuelToolEntry`; `engine/machinery-system.ts#fuelRateLPerHour`, `#roadHaulBurnL`, `#deliverDueFuel`. |

## Notes

- The tank capacity floor is enforced in `fuelBurnAgainstReserve`: the tractor can never consume the final 5 L, so a work order drains to the reserve and then pauses with a dry tank.
- `refuel` fills from the yard inventory, not by minting fuel; a yard shortfall schedules a next-morning delivery (and refuses with `LIMIT_REACHED` if the delivery would fall outside the horizon).
- `fuelDeliveryCostCents` returns `litres × (quote + 15¢)` minus the bulk tier; however it floors the quoted basis at 120¢ (see F-UT75-05).

## Finding

- **F-UT75-05 (Low)** — yard fuel delivery floors the quoted base at 120¢ (`Math.max`), disagreeing with the pump path and a below-120 macro quote.

## Stage status

**Partially functional** (source-verified): the 70 L/5 L/2,000 L buffer chain and mid-job outage gate are live and actionable; the 30 kph rating is not used for travel/fuel and the delivery quote floors at 120¢. No runtime probe.
