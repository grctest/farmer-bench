# Stage 5 — Settlement

Question: do varying electrons settle real revenue?

## What works

- **source-verified** `src/farmbench/tools/registry/diversification.ts` (order 132) computes
  `seasonSolarMj = energySeasonSolarMjTotal(ENERGY_SETTLEMENT_DAYS, day →
  regimeWeatherForDay(state, day)?.solarMj)` and a wind multiplier, then calls
  `settleEnergyContracts`.
- **source-verified** `settleEnergyContracts` computes per site
  `resourceKwh = capacityKw × performanceRatio × seasonSolarMj / 3.6` for solar (8760 h ×
  wind multiplier for wind), rounds it through `conditionFactor`, splits
  `exportKwh = kwh × ENERGY_GRID_EXPORT_SHARE` vs. contracted kWh, and pays
  `max(floorCents, contractedKwh × catalogPowerPrices().buyCentsPerKwh)`.
- **source-verified** each site-year posts once behind `energySettlementOnceKey`, writes
  `lastSettledYearIndex`/`lastSettledKwhGenerated`, and the exported share is credited to the
  power-export meter rather than paid twice.

## Gaps

- **source-verified** `energySeasonSolarMjTotal(ENERGY_SETTLEMENT_DAYS)` always sums days
  1..365 of the *current* year, regardless of the current day. A settlement call on day 30
  therefore prices a whole year of irradiation (including future days) and stamps the year
  as settled. This is the prompt's "[High] mid-season calls settle a full year" caveat and it
  is a real exploit-shaped gap: an agent can settle early and the rest of the year cannot
  settle again.
- **source-verified** the contracted floor is `annualRevenue × 0.4 × (1 − export share)`, so
  a zero-sun year still pays 40% of the flat contract; the floor is independent of realized
  generation.
- The settlement pays `revenueCents` to `other_income`, but the export kWh is credited to the
  power meter; there is no line item the agent can reconcile against `kwhGenerated`.

## Fix

- `src/farmbench/tools/registry/diversification.ts` (settle invocation): sum only observed
  days (`1..state.clock.day`) and refuse settlement before day 365 (or return a partial
  settlement with `PARTIAL_FILL`), so a year cannot be settled early.
- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`: include
  `contractedKwh`, `exportKwh` and the floor applied in the ledger memo/result data.
