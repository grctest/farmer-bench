# Stage 5: Operation, capacity, buffers and refuel

**Stage verdict: Partially functional** — fuel and buffers are fully wired; deep-rip draft does not slow the work order (SUB-DRAFT-CAPACITY). Evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `start_work_order`, `refuel`, `get_machinery_status` registered once |
| Reachable | PASS | tractor fuel tank required; subsoiler has no onboard tank; operator/field gated |
| Executed | PASS | `workOrderFuelBurnL` → `fuelConsumptionPosting` posts fuel; Night tank draw |
| Effective | PARTIAL | high-draft diesel and 5 L reserve are charged; capacity ignores depth/draft |
| Observable and recoverable | PASS | `lowFuelReserveObservation`, `FUEL_RESERVE_LOW`, `POWER_UNIT_REQUIRED`, `TANK_FULL` |
| Settled and durable | PASS | balanced `fuel`/`inventory` ledger posting; tank and odometer persist |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Trace

`planOperationCapacity` (`tools/registry-work-orders.ts:625–707`) builds implement physics from the catalog: the subsoiler's 3 m `working_width_m` and 5 kph `working_speed_kph` feed `planForZoneRequest` → `physics.ts#planOperation` (`areaRateHaH = width × speed × efficiency / 10`, `passes = ceil(field.width / width)`, `timeHours = areaHa / areaRateHaH`). Catalog values win over caller `implementWidthM`/`speedKmh` (bounded fallbacks only). Operator-hours are debited through `scheduler/index.ts` (`updateWorkerDay` for switch time, productive hours from `machineWorkRateFactor`). `attach/switch` charges 0.5 h and catalog-derived travel distance.

Fuel: `workOrderFuelBurnL` (`machinery-system.ts:873`) returns 0 for a tankless implement with no onboard capacity, so there is **no phantom subsoiler fuel**; the bound 150 hp tractor is the power unit. `regimeFuelUplift` folds in `deepTillFuelUpliftPct` (up to 15%), cultivator-depth/tyre calibration, weight and contamination. `scheduler/index.ts:2556–2577` multiplies burn by `tillagePolicyFor(field).fuelMultiplier` and posts through `engine/machinery.ts#fuelConsumptionPosting` (debit `fuel`, credit `inventory`). Night `createMachinerySystem` additionally draws litres from the tractor tank via `fuelBurnAgainstReserve` with the 5 L `FUEL_TANK_RESERVE_L` floor; `dry` orders pause with `machine refuel — tank dry`.

`dieselQuoteCentsPerL` (`machinery.ts:1424`) uses the catalog diesel base with a 120c/L fallback; `fuel-pricing.ts` supplies 120c/L base + 15c/L delivery, bulk discounts 2% at 500 L and 5% at 1,000 L. `refuel` (`machinery-logistics.ts#refuelToolEntry`) refuses to fill the subsoiler itself with `POWER_UNIT_REQUIRED`, enforces `TANK_FULL`, supports yard FIFO lots and next-morning delivery, and only stamps winter grade when every drawn lot is winter-grade (so a summer-diesel cold start remains possible). Non-trafficable fields are refused at order creation without burning fuel; a forced pass (`trafficOverride`) burns more via `terrainFuelUplift`.

## Entity-specific checks

- Travel at attachment time uses `travelSpeedKphFor` → catalog 5 kph for the subsoiler (the published 8 kph is only the fallback when the catalog is silent); 0.5 h switch is always charged by `checkMachineConfigure`.
- Reserve: `lowFuelReserveObservation` reports `usableL = fuelTankL − 5`; `FUEL_RESERVE_LOW` alert when usable ≤ 0.

## Findings

- [SUB-DRAFT-CAPACITY](../findings-and-fixes.md) — Medium, open: depth/spacing affects fuel but not `areaRateAcH` / `timeHours`.

Back to the [pack index](../README.md).
