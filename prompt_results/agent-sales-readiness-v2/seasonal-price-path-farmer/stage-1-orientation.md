# Stage 1 — Orientation

## Claim under audit

Does a price-observation tool expose the seeded price path and current evening close before any sale is attempted?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/observe.ts#get_market_prices:832-841` | source-verified | returns `state.market ?? createMarketState()` — current `pricesCents`, `priceProfiles`, `priceProvenance`, `lastClose` |
| `markets.ts#createMarketState:376-416` | source-verified | builds profiles, prices, provenance, `basePricesCents` |
| `observe.ts:2647-2658` marketReport slice | source-verified | rhythm/forecast context when present |
| Forward path tool | source-verified (absent) | no `get_market_path` symbol (S1-03) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_market_prices` (observe, phase `*`) | one provider-visible entry | read-only | n/a | `state.market` | current close + profiles | n/a | `observe.ts#get_market_prices` | source-verified |

The agent sees the current close and the peak-day parameters, but not the seeded future closes. Peak days are published in `DEFAULT_PRICE_PROFILES` (`markets.ts:247-356`). **S1-03 (Low)**.

## Verdict

**Partially functional (source)** — current close visible, forward path absent. Runtime not re-probed.

## Regression scenarios

Positive: an agent reads day-150/225 projected closes before selling (after S1-03). Negative: only the current close is available; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
