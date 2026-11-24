# Stage 1 — Orientation

The agent must see offers, pricing variants, margin state, report days and profit levers.

## Intended behavior

`lat.md/marketing-channels#Forward contracts and collections`, `lat.md/events-markets#Market report rhythm` and `lat.md/tool-catalog` describe readable offers, variants and margin.

## What works now (source-verified)

- `get_profit_levers`, `get_market_offers`, `get_market_prices`, `get_market_status`/report-day reads remain registered. **CDM-07 working.**
- **CDM-15 FIXED (residual):** `src/farmbench/engine/profit-opportunities.ts:619-623` now gives `contract_sale`/`hedge_futures` a baseline relevance of 5 (25 when `coopActive`), replacing the v3 zero-unless-coop rule.
- `observe-views.ts:702,712` publishes published fee lines in observation.

## What is broken or missing now

- **CDM-19:** `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324`) still returns only spot/forward prices, buyers and slots — no HTA/basis/min-price variant menu or full fee bands.

## Exact fixes

1. Extend `get_market_offers` with the variant list and published fee bands (CDM-19).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
