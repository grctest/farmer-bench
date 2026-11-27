# Stage 5 — Settlement

Question: do varying electrons settle real revenue rather than a flat contract?

## Design intent

`lat.md/enterprise-economics.md#Diversified enterprises`: `settleEnergyContracts` pays contracted revenue at most once per year; `#Final energy settlement guards` requires the seed to be authoritative and caller-supplied seeds to be rejected.

## What works (source-verified + runtime-probed)

- `src/farmbench/tools/registry/diversification.ts#settle_energy_contracts` (order 132, phase `M/A/E`, `:202-240`) builds `observedWeather(day)` from `regimeWeatherForDay` (`:53-67`), sums `energySeasonSolarMjTotal(365, ...)` and a wind multiplier, then calls `settleEnergyContracts` with `{solarMjSeasonTotal, windMultiplier}` and reports `weatherSource: 'state'` (`:224-236`). No caller seed/price enters this path.
- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (`:754-896`) filters sites not settled for `clock.yearIndex` (`:762-773`), computes `kwhGenerated = round(energyKwhForDay(seasonSolarMj, capacityKw, PR) * energyCapacityFactor(structure.condition))` (`:789-801`), pays `max(annualRevenueCents * 0.4, kwh * tariff)` (`:802-818`), posts a balanced cash/other_income ledger pair (`:824-836`), stamps `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor` (`:866-871`) and credits the export meter (`:881-883`).
- **Runtime-probed (pure functions):** seeds 1/2/3 produced regime season solar 6380.2 / 5614.7 / 6391.1 MJ and, for 10 solar acres at 8c/kWh, 1,361,109 / 1,197,803 / 1,363,435 cents — settled revenue is not flat across radiation years. Earlier audit claims that `runConfig.weatherSeed` was never published are **stale**: `src/farmbench/engine/run-config.ts#publishWeatherSeed` (`:365-371`) is called by `src/farmbench/engine/facade.ts#createRun` (`:184`).
- Lien gate on export: `powerExportLienBlock` (`diversification.ts:75-88`) checks collateral `power_export` plus every converted site id and redirects to `release_lien`.

## What is broken / missing for an AI agent

- Settlement is a whole-year integral available from the first M/A/E call; there is no day-index or "settled through day N" control, so an agent cannot settle incrementally as radiation arrives.
- `ENERGY_SETTLEMENT_DAYS = 365` (`diversified-enterprises.ts:277`) is hard-coded; a 1-day or partial counterfactual still integrates the full clear-sky/regime year.
- The 40% floor (`ENERGY_CONTRACTED_FLOOR_SHARE`, `:105`) can dominate in a low-radiation year, muting but not eliminating the signal; no tool publishes which branch paid.

## How to fix

- Add `settledThroughDay` to `EnergySettlementWeather` and stamp it on the site; expose `floorApplied` in the result data.
- Make settlement days a bounded parameter derived from `clock.day` when the tool is called mid-season.
