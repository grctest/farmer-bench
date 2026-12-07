# Stage 3 — Seasonal factor

Gate: **Fully functional** mechanically; calibration provenance incomplete.

Does `seasonalMarketFactor` place pre-harvest and harvest pulses into the
quoted close on the documented days?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | none; consumed inside `stepMarketPrices` |
| Handler | `seasonalMarketFactor` (`markets.ts:471-495`) |
| Engine mutation | none itself; its output is the seasonal target in the step |
| Scheduler/Night caller | `stepMarketPrices` (`markets.ts:543-544`, `560`) |
| Persisted state | reflected into `pricesCents` each evening |
| Observation/alert | peak days exposed via `priceProfiles` |
| Ledger/NAV settlement | indirectly through the quote |
| Source symbol | `src/farmbench/engine/markets.ts#seasonalMarketFactor` |
| Evidence | source-verified |

## Trace

- Two Gaussian pulses around `preHarvestPeakDay` and `harvestPeakDay`, widths
  45 and 36 days, amplitudes `PRE_HARVEST_PREMIUM = 0.04` and
  `HARVEST_DISCOUNT = 0.1` (`markets.ts:409-410`, `490-493`).
- `circularDayDistance` wraps the year boundary (`markets.ts:1072-1076`).
- Day is validated `1..365`; an unknown crop throws `TypeError`
  (`markets.ts:478-484`).
- For corn the pulses sit at day 150 (pre) and 225 (harvest), both inside a
  365-day horizon (`markets.ts:288-292`).

The pulse *shape* (4%/10%, 45/36-day widths) is a code literal, not a published
constant or catalog value. See `findings-and-fixes.md#F01-1`.
