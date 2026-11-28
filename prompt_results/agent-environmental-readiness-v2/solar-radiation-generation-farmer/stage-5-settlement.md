# Stage 5 — Settlement

Question: do varying electrons settle real revenue rather than a flat contract?

## Design intent

`lat.md/enterprise-economics.md#Final energy settlement guards` describes metered settlement keyed to the run seed and structure condition.

## What works (source-verified + runtime-probed)

- `settleEnergyContracts` (`:754-895`) is invoked by the tool (`diversification.ts:211-239`), reads the published run seed, computes `seasonSolarMj = energySeasonSolarMjTotal(ENERGY_SETTLEMENT_DAYS)` (`:780`), converts to kWh via `energyKwhForDay` (`:108`) and derates by `energyCapacityFactor(structure.condition)` (`:791-800`).
- It posts a balanced ledger entry and stamps `lastSettledKwhGenerated` / `lastSettledConditionFactor` (`:870-871`).
- **Runtime-probed:** seed-dependent season solar (5548.6 / 5614.7 / 5558.1 MJ) means settlement is not a flat constant.

## What is broken / missing for an AI agent

- `ENERGY_SETTLEMENT_DAYS = 365` (`:277`) is used unconditionally: calling settle mid-season books a whole year of revenue, with no `settledThroughDay` and no forecast-vs-realized reconciliation.
- The opportunity `sell_power_export` advertises `settle_energy_contracts` rather than the metered export tool (`profit-opportunities.ts:353`).

## How to fix

Add `settledThroughDay` derived from `clock.day`; expose per-day metered kWh; correct the advertised tool to `settle_power_export`.
