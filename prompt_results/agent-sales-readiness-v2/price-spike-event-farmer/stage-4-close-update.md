# Stage 4 — Close update

## Claim under audit

Does `stepMarketPrices` apply the event bump to a new, persistent evening close that later sales read?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets.ts#stepMarketPrices:460-535` | source-verified | evening close writes `pricesCents`, `basePricesCents`, `lastClose` |
| `market-system.ts#createMarketSystem:234-245` | source-verified | steps prices then detects a new close |
| `market-system.ts:262-276` | source-verified | writes bumped `pricesCents = basePrices × multiplier` and `spikeMultiplier` |
| `markets.ts#marketPrice:537-556` | source-verified | sales quote from `state.market.pricesCents` |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | implicit close | market system | bumped close persisted in `state.market` | `createMarketSystem` | `pricesCents`, `lastClose` | `get_market_prices` | sale quote uses bumped close | `market-system.ts:262-276`, `markets.ts#marketPrice` | source-verified |

The bumped close is persisted and read by sales. The overlay-vs-baseline disclosure gap is **PS-03 (Low)**; the unread `spikeMultiplier` field is **PS-01 (Medium)**.

## Verdict

**Partially functional (source)** — close real and persistent; disclosure/readback gaps. Runtime not re-probed.

## Regression scenarios

Positive: a spike event writes a higher close that a sale consumes. Negative: the close reverts before any sale can read it; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
