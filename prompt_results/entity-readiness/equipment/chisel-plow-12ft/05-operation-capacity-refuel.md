# Stage 5 — Operation, capacity, buffers and refuel (`till`)

**Stage verdict: Fully functional.** Evidence: source-verified; no runtime probe.

## Claim under test

Field capacity from the 3.7 m width and 150 hp draft governs acres/day, operator-hours and tractor diesel burn. The implement is tractor-drawn with no onboard fuel regime: `machineFuelBurnL` charges tractor burn, `dieselQuoteCentsPerL` quotes the catalog diesel base, `deliveredFuelPriceCentsPerL` applies 15¢/L delivery and bulk discounts (2% at 500 L, 5% at 1,000 L) against a 5 L reserve; no phantom plow fuel. Travel at 8 kph and attachment time are charged; a non-trafficable field queues the job without consuming fuel.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Work orders carry `areaRateAcH`; `get_machinery_status` publishes width/speed/acres-per-hour; `refuel`, `get_action_capacity` are provider tools | `tools/registry/machinery.ts` L685–687; `tools/registry-work-orders.ts#createOperationWorkOrder` L704–707 | source-verified | Pass |
| Reachable | Capacity derived from the bound catalog implement: width 3.7 m (authoritative), speed falls back to 6 kph when the row publishes none; caller `speedKmh` is overridden | `registry-work-orders.ts` L625–689, `PUBLISHED_WORK_SPEED_KMH = 6` L371 | source-verified | Pass |
| Executed | Scheduler posts fuel from `machineFuelBurnL` using `dieselQuoteCentsPerL`; `fuelBurnAgainstReserve` stalls at the 5 L floor; non-trafficable orders are paused before dispatch | `engine/machinery.ts#machineFuelBurnL` L1552–1583, `#fuelBurnAgainstReserve` L1493–1513; `scheduler/index.ts` L604, L971 | source-verified | Pass |
| Effective | Fuel burn changes `machine.fuelTankL` and posts cash/fuel ledger once; mud/frozen/forced uplifts charge real extra litres | `machinery.ts#terrainFuelUplift` L204–224; `regimeFuelUplift` L978–997 | source-verified | Pass |
| Observable | `FUEL_RESERVE_LOW` alert + `lowFuelReserveObservation` publish usable litres and reserve; `capacityTruthView` explains implement/tractor/fuel-buffer constraints | `machinery.ts#lowFuelReserveObservation` L1470–1486; `scheduler/capacity.ts#capacityTruthView` | source-verified | Pass |
| Settled | Delivered fuel quote = (base 120 + 15) × (1 − bulk tier); bulk tiers and fee are published helpers; no implement-owned fuel tank exists (`fuel_capacity_l = null`) | `machinery.ts#deliveredFuelPriceCentsPerL` L1378–1389; `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#FUEL_DELIVERY_FEE_CENTS_PER_L` | source-verified | Pass |

## Complete trace

- **Public tool / action + schema:** `createOperationWorkOrder`, `refuel` (`tools/registry/machinery-logistics.ts#refuelToolEntry`), `get_action_capacity`, `get_machinery_status`.
- **Registration / availability predicate:** `areaRateAcH` from catalog width/speed; `PUBLISHED_WORK_SPEED_KMH = 6` when a catalog implement row has no speed (the chisel row has `working_speed_kph: null`), so no caller can double acres/h. Switched travel uses `SWITCH_TRAVEL_KMH = 8`.
- **Handler:** `registry-work-orders.ts` L625–707 derives `implementWidthM = 3.7`, `speedKmh = 6`, `baseEfficiency = 0.8`; `planForZoneRequest` converts to acres/hour.
- **Engine mutation:** `machinery-system.ts#regimeFuelUplift` and `machinery.ts#machineFuelBurnL` compute litres; `fuelBurnAgainstReserve` draws from above 5 L; `machine.fuelTankL` decreases.
- **Scheduler / Night caller:** `scheduler/index.ts#postWorkOrderCosts` posts fuel cash using the catalog-aware quote; paused (untrafficable) orders never reach the burn path.
- **Persisted state / invariants:** `WorkOrderState.areaRateAcH`, `MachineState.fuelTankL`, ledger fuel/cash; invariant sweeps on safe-integer money.
- **Observation / alert:** `FUEL_RESERVE_LOW`, `lowFuelReserveObservation`; `capacityTruthView` labels implement-governed pace.
- **Ledger / NAV:** fuel debit `fuel`/credit `cash` once per work order; no machine-owned fuel on the tractor-drawn implement (`fuel_capacity_l = null`).
- **Exact source symbols:** `machinery.ts#machineFuelBurnL`, `#dieselQuoteCentsPerL` L1424–1455, `#deliveredFuelPriceCentsPerL`, `#FUEL_TANK_RESERVE_L` L1400, `#YARD_TANK_CAPACITY_L` L1394; `registry-work-orders.ts#PUBLISHED_WORK_SPEED_KMH`; `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`.

## Source-derived arithmetic

Delivered price at 1,000 L = (120 + 15) × 0.95 = 128.25¢/L (rounded by `fuelBulkDiscountRate`); at 500 L = 135 × 0.98 = 132.3¢/L; below 500 L = 135¢/L. Reserve = 5 L; yard tank = 2,000 L. Attach travel for one change = 0.5 h × 8 kph = 4 km. A 3.7 m implement at 6 kph with 0.8 efficiency is the capacity basis, not a caller-supplied number. These are current-source constants, not a runtime burn measurement.

## Findings

None open in this stage.

Back to the [pack index](README.md).
