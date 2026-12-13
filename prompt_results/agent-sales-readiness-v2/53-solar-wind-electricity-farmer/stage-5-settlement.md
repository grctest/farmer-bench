# Stage 5 - Settlement

Question: `settleEnergyContracts` - is revenue posted to cash/receivables, and does it depend on generation?

## What works

- `settleEnergyContracts` (`src/farmbench/engine/diversified-enterprises.ts:855-1000`) is the single kWh authority:
  - due = sites not settled this year and without the `energy-settlement:<lifecycle>:<year>` once key;
  - kWh from weather-driven solar/wind x structure condition factor (`energyCapacityFactor`);
  - price from the catalog-backed tariff (`catalogPowerPrices().buyCentsPerKwh`), never a caller;
  - `max(floor, contractedKwh x tariff)` with the 40% contracted floor on the non-export share;
  - 50% of kWh is routed to the power-export meter (`ENERGY_GRID_EXPORT_SHARE`) and settled separately by `settlePowerExport`, so one kWh is never paid twice;
  - each site-year posts `cash` debit / `other_income` credit behind its own once key (`diversified-enterprises.ts:940-985`).
- Revenue depends on generation: a low-resource year reduces metered revenue toward the floor; a high-resource year raises it.
- The tool is reachable (`settle_energy_contracts`, `src/farmbench/tools/registry/diversification.ts:261-300`) and the settlement is idempotent (`ALREADY_SETTLED`).

## What is broken or missing

- **No due-day gate.** A site can be settled on day 1 for the whole season's weather-based revenue (the tool sums days 1..365 regardless of the current day), and `lastSettledYearIndex` only prevents a second settlement in the same year. See FB-53-01.
- Revenue is cash only; there is no receivable leg for energy contracts (the contract is paid at settlement).

## Fix

See FB-53-01.
