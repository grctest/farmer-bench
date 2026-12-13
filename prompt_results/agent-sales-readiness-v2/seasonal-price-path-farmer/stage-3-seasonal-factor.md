# Stage 3 - Seasonal factor

Question: does `seasonalMarketFactor` actually place pre-harvest and harvest pulses into the quoted close on the documented days?

## Verdict

Fully functional. The Gaussian pulses are applied to the target every close, with a +4% pre-harvest premium and a -10% harvest discount; the magnitudes are uncalibrated (F01-1).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Function | `markets.ts#seasonalMarketFactor` (547-571) | source-verified | Pass |
| Day validation | Throws outside 1..365 (554-556) | source-verified | Pass |
| Unknown crop | Throws `TypeError` (557-560) | source-verified | Pass |
| Pre-harvest pulse | `PRE_HARVEST_PREMIUM` 0.04, Gaussian width 45 days around `preHarvestPeakDay` (561-566) | source-verified | Pass |
| Harvest pulse | `HARVEST_DISCOUNT` 0.1, width 36 days around `harvestPeakDay` (565-567) | source-verified | Pass |
| Reaches the close | `stepMarketPrices` target = `basePriceCents * seasonalMarketFactor(...)` (634-636); prior target at 617-621 | source-verified | Pass |
| Catalog provenance | Peak days/amplitudes/widths are code literals; only base price carries catalog provenance (`scenario.ts:646-665`) | source-verified | **Fail - F01-1** |

## Trace

`seasonalMarketFactor` computes circular day distances to the two peak days and returns `1 + 0.04*exp(-0.5*(dPre/45)^2) - 0.1*exp(-0.5*(dHarvest/36)^2)`. The step uses that factor twice: once to detrend the prior close against the prior day's target, and once to set today's target. The pulse therefore reaches the quoted close on exactly the profile days, and because the distance is circular it wraps across the year boundary. What is missing is calibration: the 4%/10% amplitudes, 45/36-day widths, peak days and the volatility/mean-reversion constants are literals not present in the source register or calibration bands, so the path is auditable as code but not as a calibrated market model.

## Findings

- **F01-1 (Medium)** - seasonal peaks, pulse shape and volatility are uncalibrated code literals. See [findings-and-fixes.md](./findings-and-fixes.md#f01-1).
