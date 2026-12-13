# Stage 5 - Fertility and yield debit

Do lost topsoil and nutrients reduce pools and settled yield?

## What works

- Erosion debits N (nitrate), P, K and organic matter from the soil pools
  (`src/farmbench/engine/soil.ts:1472-1529`), and the change is written to the
  field soil in the agronomy tick (`agronomy.ts:1504-1533`).
  `source-verified`.
- The stored `erosionLossKgHa` feeds `soilMemoryYieldFactor` inside the
  physical-quality product (`agronomy.ts:1785-1794`;
  `lat.md/crops.md#Yield and harvest`). `source-verified`.
- The soil N/P/K pools also feed `environmentalQualityBreakdown`, so erosion
  reaches NAV through the soil-quality bucket
  (`src/farmbench/engine/scoring.ts:613-661`). `source-verified`.
- Harvest nutrient export is capped by the available pool
  (`lat.md/crops.md#Yield and harvest`). `source-verified`.

## Gaps

- The erosion yield penalty and the physical pool debit are two separate
  consequences of the same number (`erosionLossKgHa`), and the observation
  publishes only the raw number - no decomposed "yield-memory penalty" versus
  "pool debit" explanation. The agent cannot tell which one is costing it.
  `source-verified`.
- The nightly debit uses `lossFraction = min(0.002, nightly/100_000)`
  (`agronomy.ts:1503`), so nutrient loss saturates at 0.2% per night of the
  pool with 2x surface enrichment regardless of how large the erosion is. A
  catastrophic erosion year is capped to the same 0.2%/night as a moderate
  one. `source-verified`.
- `applyErosionSoilDebit` returns the lost nutrients and OM share, but the
  caller discards them (`agronomy.ts:1506-1511` takes `.soil` only), so no
  notice or observation records what was lost. `source-verified`.

## Agent consequence

The debit is real and reaches both yield and NAV, but it is opaque and
saturating. Conservation is rewarded, yet the agent cannot measure the reward
short of comparing whole-field soil dumps.
