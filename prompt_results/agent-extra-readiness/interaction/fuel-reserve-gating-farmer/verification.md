# Verification - fuel reserve gating

## What was verified (source-verified)

- Pricing and delivery: `src/farmbench/engine/fuel-pricing.ts:13-58`,
  `271-322`; callers `tools/registry/machinery-logistics.ts:1052`, `1310`,
  `1411`, `engine/drying.ts:1053`, `engine/power-system.ts:377`,
  `engine/automation-effects.ts:677`, `tools/registry/storage.ts:672`,
  `tools/registry/infrastructure.ts:761`.
- Tank and reserve: `engine/machinery.ts:651-681` (`refuelTank`),
  `1461` (`FUEL_TANK_RESERVE_L`), `1538-1582` (`lowFuelReserveObservation`,
  `fuelBurnAgainstReserve`), `1621-1650` (`machineFuelBurnL`), `1406-1450`
  (`fuelConsumptionPosting`, `deliveredFuelPriceCentsPerL`).
- Burn and draw: `engine/machinery-system.ts:395-432`, `518-522`, `598-606`,
  `880-941`; `engine/scheduler/index.ts:2472-2500`.
- Cost posting: `engine/scheduler/index.ts:2053-2130`; chart
  `engine/ledger.ts:94-95`.
- Gating: `engine/scheduler/machine-capability.ts:280-325`;
  `engine/scheduler/index.ts:1203-1222`;
  `engine/scheduler/capacity.ts` (`fuel-buffer` constraint);
  `tools/registry/scheduler.ts:1530-1549`.
- Refuel tool: `tools/registry/machinery-logistics.ts:900-1205`.
- Observation: `engine/observe.ts:228-254`; `engine/observe-views.ts:2004`,
  `2018`, `4281-4317`, `4504-4506`; `engine/machinery-system.ts:2360-2375`.
- Tests consulted (not run): `tests/unit/engine/p1-fuel-refuel.test.ts`,
  `tests/unit/w3-fuel.test.ts`.

## What was not verified

- No dispatcher probe, no fixed-seed run: source-only batch, runtime **not
  re-probed**.
- No full test suite and no `lat check`.
- Actual litre-level deltas over a season were not computed; FR-01 and FR-02 are
  derived from the source formulas and their call sites.
- Whether the double expense is intentional (two accounts for two views) was not
  confirmed by an author; the account chart shows both are expense accounts.

## Queries and reads used

- `grep` for
  `machineFuelBurnL|refuelTank|FUEL_TANK_RESERVE_L|fuelDeliveryCostCents`,
  `fuel_expense`, `fuelConsumptionPosting`, `postFuelTankLeakCostOnce`,
  `workOrderFuelBurnL`, `fuelTankL` over `src/` and `tests/`.
- `read` of `fuel-pricing.ts` (full), `machinery.ts:1455-1660`,
  `machinery-system.ts:395-432`, `518-525`, `880-942`, `2200-2260`,
  `2360-2375`; `scheduler/index.ts:2050-2130`, `2460-2510`;
  `machine-capability.ts:280-325`; `machinery-logistics.ts:900-1210`;
  `inputs.ts:960-1030`; `observe.ts:215-260`; `observe-views.ts:4500-4520`;
  `tools/registry/scheduler.ts:1160-1230`, `1520-1555`;
  `tests/unit/engine/p1-fuel-refuel.test.ts:30-60`;
  `tests/unit/w3-fuel.test.ts:85-115`.
- `lat.md` reads: `machinery-labor.md` (fuel and logistics, inputs and upkeep),
  `scheduler.md` (scheduling loop, capacity), `simulation.md`, `tool-domains.md`.

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| Reserve is a real floor with five consumers | `machinery.ts:1461`, `1562-1582`; `machine-capability.ts:293-305`; `observe.ts:228-254` | source-verified |
| Dispatch refuses a dry tank | `machine-capability.ts:293-305` | source-verified |
| Tank draw is capped by the reserve | `machinery-system.ts:416-430` | source-verified |
| Charge uses the full theoretical burn | `scheduler/index.ts:2477-2495` | source-verified |
| Fuel expensed at refuel and at burn | `machinery-logistics.ts:1122-1145`; `scheduler/index.ts:2072-2115` | source-verified |
| Resume paths ignore fuel | `tools/registry/scheduler.ts:1530-1549`; `scheduler/index.ts:1710-1810` | source-verified |
| Season-level evidence | not run | runtime not re-probed |
