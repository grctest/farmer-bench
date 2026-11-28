# Stage 3 — Seasonal factor

## Claim under audit

Does `seasonalMarketFactor` actually place pre-harvest and harvest pulses into the quoted close on the documented days?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets.ts#seasonalMarketFactor:433-457` | source-verified | Gaussian pulses at `preHarvestPeakDay`/`harvestPeakDay`; `1 + 0.04·pre − 0.10·harvest` |
| Live caller | source-verified | `stepMarketPrices:520-526` sets `target = basePriceCents × seasonalMarketFactor(...)`; `:498-522` writes `pricesCents` |
| Published peaks | source-verified | `markets.ts:247-356` — corn/soybean 150/225, wheat 85/130, cut_flowers 45/250, sunflower_flowers 130/215 |
| Constants | source-verified | `PRE_HARVEST_PREMIUM`, `HARVEST_DISCOUNT` are literals (`:371-372`) — S1-01 |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | no caller day override | n/a | target includes pulse | evening close | `state.market.pricesCents` | `get_market_prices` | sale quote uses pulsed close | `markets.ts#seasonalMarketFactor`, `#stepMarketPrices` | source-verified |

The 4% premium and 10% discount reach the close via the mean-reverting target. Catalog provenance is absent for the pulse constants (S1-01) but the pulse effect itself is real.

## Verdict

**Fully functional (source)** for pulse effect; S1-01 concerns provenance, not reachability. Runtime not re-probed.

## Regression scenarios

Positive: day-225 corn close is depressed relative to the smooth trend target. Negative: an out-of-range day raises `RangeError` at `markets.ts:440-442`.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
