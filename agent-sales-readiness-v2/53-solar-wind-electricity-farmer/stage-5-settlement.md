# Stage 5 — Settlement

Settlement is the strongest part of this persona's loop: `settleEnergyContracts` meters solar and wind from state weather, derates by structure condition, pays the greater of a contracted floor and metered revenue into cash, and credits half the kWh to the state power-export meter. Two timing/provenance issues remain.

## What works

- `settleEnergyContracts` (`src/farmbench/engine/diversified-enterprises.ts:687-824`) selects sites not yet settled this year (`:694-706`), so each site settles at most once per year (`ALREADY_SETTLED`/`NO_ENERGY_SITES` codes).
- Solar kWh = `energyKwhForDay(seasonSolarMj, capacityKw, performanceRatio)` (`:99-109,732`); wind kWh = `capacityKw × performanceRatio × 8760 × windMultiplier` (`:729-732`); both are derated by `energyCapacityFactor(structure.condition)` (`:728,733`). [[lat.md/weather#Daily weather]]
- Revenue = `max(floor, metered)` (`:734-745`) posted to cash/other_income with a balanced ledger and `finance.cashCents` recomputed (`:752-776`). Result data reports kWh, condition factor, export kWh and the weather inputs (`:812-822`).
- 50% of generated kWh is credited to the export meter via `creditPowerExportMeter` (`:744,766-811`; `src/farmbench/engine/power-system.ts:302-339`), linking energy settlement to the net-metering path.

## What is broken or missing for an AI agent

- **F-01:** the weather source is `energyWeatherSeedForState(state)`, whose run-seed field is never written — revenue is seed-independent and may not match observed weather.
- **F-04:** metering is partial-year (`state.clock.day`) with a 40% floor that can silently bind; no `daysMetred` or preview is published. [[lat.md/validity#Calibration and performance]]
- **F-07:** no `adjustNeighbourStanding` call (contrast agritourism at `:476-481`), and no NAV/cash reconciliation in the settlement result.
- The handler takes no `dry_run`, so an agent cannot preview a settlement before committing the once-per-year action.

## How to fix

1. Thread `runConfig.weatherSeed` from the runner (F-01) and echo it in result data.
2. Meter the full year or expose `daysMetred` plus a projected full-year preview (F-04).
3. Add a settlement ticket with cash, NAV delta and, if intended, standing; gate with `dry_run`.

## Evidence

`src/farmbench/engine/diversified-enterprises.ts:687-824`; `src/farmbench/tools/registry/diversification.ts:116-166`; `src/farmbench/engine/power-system.ts:302-339`; [[lat.md/events-markets#Markets and prices]] Probe unavailable (EIO), see F-09.
