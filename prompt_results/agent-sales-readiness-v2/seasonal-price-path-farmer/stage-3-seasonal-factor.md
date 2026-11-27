# Stage 3: Seasonal factor

## Claim under audit

Does `seasonalMarketFactor` place pre-harvest and harvest pulses into the quoted close on the documented days?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `seasonalMarketFactor` | source-verified | `markets.ts:433-457` — Gaussian pulses at `preHarvestPeakDay`/`harvestPeakDay` with `PRE_HARVEST_PREMIUM=0.04` and `HARVEST_DISCOUNT=0.1`, within-day 1..365 validation. |
| Live caller | source-verified | `stepMarketPrices:520-526` sets `target = profile.basePriceCents × seasonalMarketFactor(crop, day)`, so the pulse reaches `pricesCents`. |
| Published peaks | source-verified | corn/soybean day 150/225; wheat 85/130; cut_flowers 45/250; sunflower_flowers 130/215 (`markets.ts:247-356`). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Pulse | no caller day override | n/a | `target` includes the seasonal factor | evening close only | `state.market.pricesCents` | `get_market_prices` | sale quote uses the pulsed close | `markets.ts#seasonalMarketFactor`, `#stepMarketPrices` | source-verified |

## Verdict

**Fully functional (source).** The 4% premium and 10% discount reach the close source-verified. No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: day 225 corn close is lower than the smooth trend target. Negative: day 1 out-of-range raises `RangeError` (`markets.ts:440-442`).

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
