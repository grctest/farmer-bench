# Stage 1: Orientation

Verify offers, pricing variants, report days, cash bids, buyer standing, contracts, positions and margin state are visible without caller-supplied prices becoming truth.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_market_prices` (observe.ts), `manage_markets` (market-rhythm.ts `markets/M/A/E`, calendar/bid), `get_market_standing` (market-channels.ts `markets/*`), `get_options` (advanced-systems.ts `options/*`), `get_profit_levers` (profit-levers.ts).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | markets.ts/advanced-systems.ts/market-channels.ts/info-economy.ts/market-rhythm.ts entries | source-verified | Pass |
| Reachable | phase * reads; M/A/E mutators | source-verified | Pass |
| Executed | forwardOfferPriceCents→observe.ts:1580/quotes.ts:663 | source-verified | Pass |
| Effective | engine-marked prices only | source-verified | Pass |
| Observable | get_options positions/readouts | source-verified | Pass |
| Settled/durable | n/a read-only | source-verified | N/A |

## Complete trace

- **Public tool/action and schema:** `get_market_prices` (`*`), `manage_markets` (M/A/E), `get_market_standing` (`*`), `get_options` (`*`), `get_profit_levers` (`*`)
- **Registration and availability predicate:** Unique entries with correct domains/phases.
- **Handler / dispatcher validation & normalization:** Read handlers call engine market/standing/options helpers; caller prices are not used as truth.
- **Engine mutation:** No mutation.
- **Scheduler / Night caller:** `advanceMarketRhythmNight` updates report-day state (market-rhythm.ts:83 → finance-system.ts:148).
- **Persisted state and invariants:** Positions, contracts and standing persisted and validated.
- **Observation / alert / recovery:** Offers, bids, standing, positions and margin returned with enabling tools.
- **Ledger / NAV settlement:** No cash effect from reads.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
