# 01 — Orientation

**Stage goal:** the agent can see tank level, capacity, reserve, yard diesel and
the delivered price before committing work.

## What works

Every orientation readout is live and derived from persisted state.

| Readout | Tool | Evidence |
|---|---|---|
| Tank litres, capacity, 5 L reserve, usable litres, low-reserve flag, cold-start risk, `inFuelRegime` | `get_machinery_status` | `probe-01` (`machineFuel` rows) |
| Diesel lots with quantity, unit, book value and persisted `fuelGrade` | `get_inventory` | `probe-01` (`dieselLots`: `L-001` 1000 L / 120000 c / summer) |
| Yard diesel, yard capacity, per-machine fuel/reserve, `lowReserveCount`, pending deliveries, quote, delivery fee, elevator premium, bulk tiers, `enablingTool` | `get_observation` → `data.v6.fuel` | `probe-01` (`v6.fuel`) |
| Per-machine `lowReserve` + `FUEL_RESERVE_LOW` alert code | `buildObservation` (`v6.fuel.machines`) | `probe-01`, `probe-06` |
| Per-machine rate (`pumpRateLPerHour`) | `get_machinery_status` (catalog row) | `tools/registry/machinery.ts:831` |
| Low-reserve notice in `notices` with `enablingTool: 'refuel'` | `get_observation` | `probe-06` |

The published readouts match the numbers the engine later settles:

- quote `120 c/L`, delivery fee `15 c/L`, elevator pump premium `20 c/L`,
  tiers `1000 L → 5%` and `500 L → 2%` (`probe-01`, matching
  `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`).
- reserve `5 L` in both `get_machinery_status` and `v6.fuel`
  (`src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`).
- yard capacity `2000 L` (`src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`).

## What is broken or missing

- **No burn forecast.** No readout projects litres for a queued or planned work
  order. `v6.fuel` has no forecast/burn key (`probe-01`: `burnForecastKeys: []`),
  and `get_machinery_status` publishes only the rate, not a per-field/per-order
  projection. The engine already can compute one
  (`machineFuelBurnL` + `workOrderFuelBurnL`); it is only used inside the
  pre-flight refusal (`registry-work-order-activation.ts:1087`, which returns
  `requiredL` after the fact). An agent must reproduce area ÷ `areaRateAcH` ×
  `fuel_l_per_hour` itself, then add the ~11% uplift observed in `probe-03`.
- **Observation fuel block is nested and off the top level.** `buildObservation`
  returns `fuel` inside `v6` (`observe.ts:940`, `:4270`), not alongside
  `cashCents`, `finance`, `capacity`. An agent scanning top-level keys finds no
  fuel block (`probe-01`: top-level keys lacked `fuel`).
- No fuel-burn-per-acre or per-hour in the observation (only the raw catalog
  rate and state), and no "days of fuel left" readout.

## Fixes

- Publish `v6.fuel.projection` (or a top-level `fuel` alias) with
  `{machineId, rateLPerHour, uplift, burnPerAcreL}` from
  `machineFuelBurnL`/`workOrderFuelBurnL`, marked advisory (not a settlement
  input). See F5.
- Mirror `fuel` at the top level of the observation (or document the `v6`
  nesting) so an agent does not miss the block. See F8.
- Pass the catalog diesel product into `buildObservation`'s `dieselQuoteCentsPerL`
  call (`observe.ts:413`) so `quoteCentsPerL` tracks the catalog base. See F6.

## Evidence

- `probes/probe-01-orientation.seed1.out` — orientation readout set and absence
  of a burn forecast.
- `probes/probe-06-settlement-evidence.seed1.out` — low-reserve notice
  (`FUEL_RESERVE_LOW`, `enablingTool: refuel`) and `lowReserveCount: 1`.
