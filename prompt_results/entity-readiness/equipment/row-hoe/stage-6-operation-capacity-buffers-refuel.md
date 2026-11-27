# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| 120¢/L + 15¢ delivery, 2% at 500 L, 5% at 1000 L | `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS:4-7`, `#DIESEL_PRICE_CENTS_PER_L:10`, `#FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `#fuelBulkDiscountRate:15-23`, `#fuelDeliveryCostCents:32-42` | `source-verified` | Effective | Pass — `@lat` design matches, and `refuel` uses shared `dieselQuoteCentsPerL` (`tools/registry/machinery-logistics.ts:214-225`) |
| 5 L reserve enforced before order starts | `engine/machinery.ts#FUEL_TANK_RESERVE_L:819`, `#fuelBurnAgainstReserve:912-932`, `#lowFuelReserveObservation:889-905`; `engine/machinery-system.ts:253-258,276-288,923-952` | `source-verified` | Executed / Observable | Pass for machines with `fuelTankL`: dry tank pauses the order with `machine refuel — tank dry` and a `FUEL_RESERVE_LOW` notice |
| Condition/hours/weather scale 6.1 m capacity | `engine/machinery.ts#machineWorkRateFactor:214-221`, `#weatherWearMultiplier:95-118`; `engine/scheduler/index.ts:600`; `engine/physics.ts#planOperation:33+` | `source-verified` | Effective | Partial — `machineWorkRateFactor` scales productive hours; width/speed are caller defaults and catalog width is unused (`RH-003`) |
| Partial field stops at stored boundary | `engine/scheduler/work-orders.ts#advanceWorkOrder:847-863`, coverage masks `#coverageGridForOrder` / `#rasterizeOrderCoverage` (documented `lat.md/scheduler.md:15-23`), `commitZone` | `source-verified` | Executed | Pass — acres-exact progress with bounded cell masks |
| Empty tank queues refuel instead of silently completing | `engine/machinery-system.ts:253-258,276-288`; `runner/dispatcher.ts` rejection codes | `source-verified` | Recoverable | Pass for tanked machines; a hoe-only tank is invented by `refuel` (`RH-005`) |
| No seed/grain buffer; diesel governs | catalog `row_hoe` `grain_tank_bu: null`, `fuel_capacity_l: null` (`equipment.json:599-624`); `engine/machinery-system.ts#fuelCapacityFor:407-413` vs `tools/registry/machinery-logistics.ts:240-243` | `source-verified` | Effective | **Fail** — `fuelCapacityFor` correctly returns null, but `refuel` falls back to `defaultFuelCapacityL()` = 100 L and `fuelRateLPerHour` falls back to 12 L/h for kind `weeder`, inventing an on-board regime on the implement (`RH-005`) |

## Full end-to-end trace

- **Public tool / exact schema:** `refuel` (`action: refuel`, `phase: M/A/E`, generated schema admits `machineId`, `litres`, `source`, `grade` — `tools/input-schema-fallbacks.json#refuel`); `start_work_order` with `implementWidthM`/`speedKmh`; `get_observation`/`get_machinery_status` for reserve readout (`fuelReserveL`, `usableL`, `lowFuelReserve` at `tools/registry/machinery.ts:264-275`).
- **Registration / availability:** `refuelToolEntry` included once at `tools/registry/machinery.ts:841`; no state predicate; provider-visible.
- **Handler:** `refuel` litres/grade/source checks `tools/registry/machinery-logistics.ts:194-213`, invented capacity `:240-243`, space/swap `:244-260`, pump path `:261-334`, yard path `:336-404`.
- **Engine mutation:** `refuelTank` (`engine/machinery.ts:318-324`), `consumeDiesel`, ledger postings; `fuelBurnAgainstReserve` (`engine/machinery.ts:912-932`) at Night (`machinery-system.ts:253-258`).
- **Scheduler / Night caller:** `workOrderFuelBurnL` (`engine/machinery-system.ts:432-455`) called by `engine/scheduler/index.ts:1567-1575`; costs posted by `postWorkOrderCosts` (`:1212-1246`); fuel delivery morning path `deliverDueFuel` (`:536-612`).
- **Persisted state + invariants:** `machine.fuelTankL`, `machine.fuelCapacityL`, `machine.winterDiesel`, yard inventory lots, `state.scheduled` fuel deliveries; invariant checks on money/inventory quantities.
- **Observation / alert:** `FUEL_RESERVE_LOW` (`engine/machinery-system.ts:923-952`), `FUEL_GELLING_RISK` (`:867-917`), `FUEL_DELIVERED` (`:598-609`); status `usableL`/`lowFuelReserve` at `tools/registry/machinery.ts:265-275`; enabling-tool gaps (`RH-015`).
- **Ledger / NAV settlement:** yard `inventory`/`prepaid_expenses`, pump `fuel_expense`/`cash`, work-order burn `fuel`/`cash`; NAV excludes consumable fuel lots except inventory valuation.
- **Callers / rollback / duplicates / units:** litres are safe integers (`tools/registry/machinery-logistics.ts:195`), burn amounts rounded to 0.01 L; `TANK_FULL`/`TANK_CAPACITY`/`INSUFFICIENT_FUNDS` reject without mutation.
- **Evidence class:** all `source-verified`.

## Finding references

- `RH-005` — invented tank/burn for an implement declared `fuel_capacity_l: null` (High).
- `RH-003` — caller-forged area rate (High).
- `RH-015` — missing enabling tools on fuel notices (Low).
