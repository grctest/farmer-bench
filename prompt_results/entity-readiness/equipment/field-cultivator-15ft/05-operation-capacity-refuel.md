# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Fully functional**

## Claim under test

Field capacity from the 4.6 m width and 150 hp draft governs acres/day, operator-hours and tractor diesel burn. The implement is tractor-drawn with no onboard fuel, so `machineFuelBurnL` charges tractor burn while `dieselQuoteCentsPerL` quotes the catalog diesel base and `deliveredFuelPriceCentsPerL` applies 15¢/L delivery with 2%/5% bulk discounts at 500/1,000 L against a 5 L reserve — no phantom cultivator fuel. Travel at 8 kph and attachment time are charged; a non-trafficable field queues without fuel.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Catalog width drives capacity | `implementWidthM` taken from catalog `working_width_m` (4.6) over caller `implementWidthM`; caller geometry echoed in `ignoredArgs` | `src/farmbench/tools/registry-work-orders.ts` (~L625-707) | source-verified |
| Speed fallback for cultivator | `working_speed_kph:null` → `PUBLISHED_WORK_SPEED_KMH=6`; catalog `acres_per_hour:null` so width×speed plan is used | same (~L371, ~L674-687) | source-verified |
| Acres/hour plan | `planForZoneRequest` produces `areaRateAcH`; `machineWorkRateFactor(condition)` scales productive hours (condition 60 → ~0.867 vs 90 → 1.0) | `src/farmbench/engine/scheduler/index.ts` (~L1108-1116); `machinery.ts#machineWorkRateFactor` | source-verified |
| Tractor burn only | Fuel burn charged on `isPowerUnit && machine.fuelTankL !== undefined`; implement has `fuel_capacity_l:null` and no tank stamp | `src/farmbench/engine/machinery-system.ts` (~L380-408); `catalogFuelStamp` in machinery.ts | source-verified |
| Burn formula | `machineFuelBurnL(hours, rate, calibrationUplift, terrainUplift, qualityUplift)` rounds to 0.01 L | `src/farmbench/engine/machinery.ts#machineFuelBurnL` (~L1552-1583) | source-verified |
| Diesel quote | catalog base (fallback `DIESEL_PRICE_CENTS_PER_L=120`), supply shock, macro coupling | `machinery.ts#dieselQuoteCentsPerL` (~L1424-1455) | source-verified |
| Delivered price | `(diesel + 15c/L delivery) × (1 - bulkRate)`; tiers 1000 L/5%, 500 L/2% | `machinery.ts#deliveredFuelPriceCentsPerL` (~L1378-1389); `src/farmbench/engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS` | source-verified |
| 5 L reserve | `FUEL_TANK_RESERVE_L=5`; `lowFuelReserveObservation`, `fuelBurnAgainstReserve`, `FUEL_EMPTY`/`FUEL_RESERVE_LOW` | `machinery.ts#FUEL_TANK_RESERVE_L` (~L1400), `#lowFuelReserveObservation`; `machine-capability.ts` (~L290-305) | source-verified |
| Travel 8 kph + attach 0.5 h | `SWITCH_TRAVEL_KMH=8`, `ATTACH_SWITCH_HOURS=0.5`, `switchKm = switchHours × speed` | `machinery.ts#checkMachineConfigure` (~L777-783, ~L959-974) | source-verified |
| Non-trafficable queues without fuel | Scheduler pauses before burn; `workWeatherContext` yields no progress; fuel drawn only on worked hours | `scheduler/index.ts` (~L971-979); `machinery-system.ts` (~L410-418) | source-verified |

## Full trace

- **Public tool / schema.** `start_work_order` (width/speed optional but catalog-authoritative), `activate_work_order`, `refuel {machineId, litres?}`, `buy_fuel`/input-order tools using `dieselQuoteCentsPerL`, `configure_machine` (charges attach switch).
- **Registration/availability.** Work-order tools in `schedulerToolEntries`; `refuel` and configure in `machineryToolEntries`/`machineryConfigurations`; single registrations.
- **Handler → engine mutation.** `createOperationWorkOrder` resolves catalog width/speed → `areaRateAcH`; `activate_work_order` binds tractor + implement; Night wear pass draws tractor tank via `fuelBurnAgainstReserve`, stamps `fuelTankL`, emits `FUEL_RESERVE_LOW`, and applies mud/frozen/forced/calibration/quality uplifts.
- **Scheduler/Night.** Per-phase `productiveHours = hours × workRateFactor(tractor) × workRateFactor(implement) × (1-slip)`; acres worked = `productiveHours × areaRateAcH`; non-trafficable orders paused pre-burn.
- **Persisted state / invariants.** `workOrder.areaRateAcH`, `machine.fuelTankL`, `machine.engineHours`, `machine.mudWorkHours` persisted; `assertStateInvariants` checks finite/positive fuel and machine references.
- **Observation.** `get_action_capacity` publishes area rate and capacity; `FUEL_RESERVE_LOW → refuel`, `FIELD_NOT_TRAFFICABLE → end_day`.
- **Ledger/NAV.** Work-order fuel cost posts via `postWorkOrderCosts` using `dieselQuoteCentsPerL` then delivery pricing; no cash on refusal; fuel is an expense, not a minted asset.
- **Recovery.** Empty tank → `refuel`; non-trafficable → `end_day`/wait; underpowered → `configure_machine` (stage 2).

## Note

The cultivator's catalog `working_speed_kph` and `acres_per_hour` are both `null`; capacity is derived from the authoritative 4.6 m width and the shared 6 kph field-speed fallback. `get_machinery_status` publishes `workingWidthM: 4.6`, `workingSpeedKph: null`, `acresPerHour: null` (CAP-OBS resolved — width is live, ac/h is derived at work-order creation). No phantom cultivator tank is stamped.

Back to [index](README.md).
