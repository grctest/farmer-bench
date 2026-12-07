# Stage 7 — Caller-price rejection

Gate: **Fully functional**.

Is a caller-supplied spike price rejected in favour of the engine quote?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `sell_spot`, limit fills |
| Handler | `sell_spot` rejects price aliases (`markets-tool-sell-spot.ts:247-259`) |
| Engine mutation | none on rejection |
| Scheduler/Night caller | fill at quote (`market-system.ts:1628-1635`) |
| Persisted state | none |
| Observation/alert | `CALLER_PRICING_IGNORED` |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` |
| Evidence | source-verified |

## Trace

The spiked quote is engine state (`pricesCents`); a caller cannot pass it. Price
aliases are rejected (`IGNORED_SALE_PRICE_ARGS`, `markets.ts:156-168`) and
`sellSpotLot` caps any price at 2× the authoritative quote and settles
sample-grade lots at the engine quote (`markets.ts:942-949`). Limit orders fill
at `quoteCents`, not the caller limit (`market-system.ts:1628-1685`).
