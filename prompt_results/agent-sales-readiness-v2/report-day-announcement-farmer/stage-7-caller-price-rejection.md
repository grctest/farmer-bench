# Stage 7 — Caller-price rejection

Gate: **Fully functional**.

Can the agent sell at the engine-derived post-report quote, with any forged
caller price rejected?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `sell_spot`, `place_limit_order` + Night executor |
| Handler | `sell_spot` rejects price args (`markets-tool-sell-spot.ts:247-259`) |
| Engine mutation | none on rejection |
| Scheduler/Night caller | limit fills at engine quote (`market-system.ts:1601-1671`) |
| Persisted state | none on rejection |
| Observation/alert | `INVALID_SALE` / `CALLER_PRICING_IGNORED` |
| Ledger/NAV settlement | none on rejection |
| Source symbol | `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` |
| Evidence | source-verified |

## Trace

The post-report quote is whatever `state.market.pricesCents` holds (including the
rhythm step during its window). `sell_spot` prices from
`counterpartySalePriceCents` (`markets-tool-sell-spot.ts:266-270`) and refuses
caller-supplied price aliases (`IGNORED_SALE_PRICE_ARGS`, `markets.ts:156-168`).
A 2× anti-mint cap and sample-grade settlement further bound any price that
reaches `sellSpotLot` (`markets.ts:942-949`).
