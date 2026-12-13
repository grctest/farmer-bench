# Stage 6 - Forecast-driven sale

Can the agent act on its forecast and realize a different sale price?

**Verdict: Partially functional - timing is possible, but nothing binds a
forecast to a sale.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Spot sale | `sellSpot`/`sellSpotLot` take a price argument gated by `priceIsStateDerived` | `src/farmbench/engine/markets.ts:787-820`, `:940-1000` |
| Sale price authority | canonical lot quote unless the price is state-derived | `src/farmbench/engine/markets.ts:952-959` |
| Marketing plan scoring | acreage match, sale-share sanity, strategy coherence - no forecast input | `src/farmbench/engine/marketing-plan.ts:256-329` |
| Plan targets | `targetPriceCentsPerUnit` is stored and displayed only | `src/farmbench/engine/state/sensing-state.ts:60-72`, `src/farmbench/tools/registry/info-records.ts:125-140` |
| Forecast consumers | calibration/value reads only | `src/farmbench/tools/registry/info-economy.ts:1282-1315`, `src/farmbench/tools/registry/info-value.ts:151-166` |

## Trace

The agent can time a sale: it reads a forecast, calls `get_forecast_calibration`,
and chooses which day to sell. The market path is deterministic per seed, so a
better forecast can genuinely lead to a better realized price through timing.
But the engine does not connect the two: no sale reads the forecast, the
marketing plan's target price, or the calibration score. There is no HTA/limit
order that a forecast can populate, and no reward or penalty for accuracy.

## What works

- Timing decisions are possible and the price the agent sells at is the
  engine quote.

## What is broken

- The documented "forecast-driven selling" loop is advisory-only: a perfect
  forecast and a useless one settle identically for the same sale (PF-1).
- The persisted forecast records never resolve, so the agent's own record of
  outcomes stays empty (PF-2).

## Fix

Add a forecast-bound resting order (or a plan target that the sale tool can
execute) so a forecast can change the executed sale price; and resolve
`state.forecasts` records at the close so the loop is auditable.

## Evidence class

source-verified.
