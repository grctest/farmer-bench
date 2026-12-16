# Stage 3 — Yard and machine reserves

**Verdict: partially functional.** Machine reserve semantics are solid; there is no yard reserve floor, and the yard's usability after a delivery is broken by the missing grade stamp.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `refuel` yard branch; `YARD_TANK_CAPACITY_L` = 2,000; `FUEL_TANK_RESERVE_L` = 5 | source-verified |
| Reachable | pass | capacity check includes on-hand + incoming (`pendingFuelLitres`) + requested | source-verified |
| Executed | pass | `TANK_FULL`, `TANK_CAPACITY`, `POWER_UNIT_REQUIRED`, `VALIDATION_ERROR` (ungraded lot) are distinct rejections returned without mutation | source-verified |
| Effective | partial | machine tank never falls below 5 L (`fuelBurnAgainstReserve`); yard can be drawn to 0 L because `fromYard = min(fill, yardStock)` has no floor | source-verified |
| Observable | pass | `lowFuelReserveObservation` publishes usable litres and `FUEL_RESERVE_LOW` | source-verified |
| Settled/durable | partial | yard lots are durable inventory; delivered lots lack `fuelGrade` so they are durable but undrawable (FL-1) | source-verified |

## Trace

- Tool/action: `refuel` (`source: 'yard'`), `get_machinery_status`, `get_inventory`.
- Handler: `refuelToolEntry` → `consumeDiesel` (`src/farmbench/tools/registry/machinery-logistics.ts:1467`) → `refuelTank` (`src/farmbench/engine/machinery.ts:591`).
- Engine mutation: machine `fuelTankL`/`fuelCapacityL`/`winterDiesel`/`coldStartRiskPct`; inventory lot quantities and values.
- Scheduler/Night: tank leak settlement (`postFuelTankLeakCostOnce`, `fuel-pricing.ts:262`) consumes persisted `fuel_tank` condition; delivery in morning.
- Persisted state/invariants: machine tank ≥ reserve after burn; yard capacity is enforced only upward (capacity), never as a reserve.
- Observation/alert: `FUEL_RESERVE_LOW`; `TANK_CAPACITY` reports `capacityL`, `onHandL`, `incomingL`, `requestedL`, `structureId`, `structureCondition`.
- Ledger/NAV: diesel inventory is an asset; delivered lots carry `valueCents`.
- Exact symbols: `YARD_TANK_CAPACITY_L` (machinery.ts:1378), `FUEL_TANK_RESERVE_L` (1384), `fuelBurnAgainstReserve` (1477), `refuelTank` (591).

## Notes

- FL-4: no `YARD_TANK_RESERVE_L` or equivalent exists. A yard draw can leave the tank at zero; the only recovery is a next-morning delivery, which the persona experiences as a one-day stockout.
- FL-1: the delivered lot from `deliverDueFuel` (machinery-system.ts:1167-1179) has no `fuelGrade`; `refuelEntry` refuses to assume summer/winter and returns `VALIDATION_ERROR` for such a lot (machinery-logistics.ts:1062-1077). Opening diesel is stamped `fuelGrade: 'summer'` (`scenario.ts:614`), so the blockade appears only after the opening lot is consumed.
