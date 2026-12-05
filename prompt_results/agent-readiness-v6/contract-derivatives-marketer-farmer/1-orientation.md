# Stage 1 — Orientation

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Tool / schema | Registration | Handler / read | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_market_prices` (*) | observe order 19, phase `*` | returns whole `state.market` (prices, contracts, futures positions, lastClose) | none | prices stepped evening close in market-system | market state | — | none | `tools/registry/observe.ts#get_market_prices`; `engine/markets.ts#stepMarketPrices` | source-verified | Pass |
| `manage_markets` calendar/bid (M/A/E; enable in Stage 6) | market-rhythm order 114 | calendar returns MARKET_REPORTS + alert ids; bid returns `cashBidCents` (noisy ±2% per lat) | calendar/bid: none | rhythm applied Night (`advanceMarketRhythmNight`, finance-system) | appliedReports markers | 7-day report alerts when enabled | none | `tools/registry/market-rhythm.ts#manage_markets`; `engine/market-rhythm.ts#cashBidCents/#MARKET_REPORTS` | source-verified | Partially — bid payload carries no noise/band disclaimer field |
| `get_market_standing` (*) | market-channels order 80 | defaults count, blacklist, counterparty standing, direct sales | none | n/a | marketSalePaths seam | standing/blacklist visible every round | none | `tools/registry/market-channels.ts#get_market_standing` | source-verified | Pass |
| `get_options` (*) | advanced-systems order 111, readOnly | per-position intrinsic + mark (persisted nightly mark preferred, labelled `markSource`), catalog premium | none | marks persisted by `markOptionsToMarket` Night | options positions + marks | margin state via position.marginCents/markValueCents | none | `advanced-systems.ts#get_options` (`optionsTool`); `engine/options.ts#optionNightMark` | source-verified | Pass |
| `get_profit_levers` (*) | profit-levers order 151.5 | validated opportunities + advisory band (settlementAuthority:false) | none | n/a | — | prerequisites per lever | none | `tools/registry/profit-levers.ts#profitLeversToolEntries` | source-verified | Pass |

## Trace

Dispatcher/registry gates as in audit 34 (duplicate-name throw at construction, phase+prerequisite availability, Ajv validation, invariant rollback). Prices are engine state: `stepMarketPrices` evening-only idempotent close (`lastClose`), spike multiplier applied in `market-system.ts` after the step, rhythm steps applied at finance Night — all three layers are source-verified and none reads caller prices. `get_options` correctly derives underlying from `marketPrice(state.market, underlyingCropId)` (never the caller), and prefers the persisted nightly mark while labelling provenance (`persisted_nightly` vs `live`) — a stale-mark caveat an agent can see.

Caller-supplied prices becoming truth: `manage_markets action=bid` takes only crop (seed from dispatcher context); `get_market_prices` ignores args. No orientation tool was found that accepts a price and echoes it as market truth. Futures margin state (marginCents, call deadlines) is visible inside `get_market_prices` market dump and via `close_position`/`deposit_futures_margin` responses, but there is no dedicated futures-status read — minor discoverability friction, not a gate failure.

## Gate verdict: Partially functional (bid disclaimer only)
