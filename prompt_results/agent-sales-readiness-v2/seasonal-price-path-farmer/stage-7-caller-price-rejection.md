# Stage 7 — Caller-price rejection

Gate: **Fully functional**.

Does a forged caller-supplied price get rejected in favour of the
engine-derived quote?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `sell_spot`, `settle_elevator`, limit fills, contract rails |
| Handler | `sell_spot` rejects attempted price args (`markets-tool-sell-spot.ts:247-259`) |
| Engine mutation | none on rejection; state unchanged |
| Scheduler/Night caller | limit fills use engine quote only (`market-system.ts:1601-1671`) |
| Persisted state | none |
| Observation/alert | `INVALID_SALE` / `CALLER_PRICING_IGNORED` with `ignoredArgs` |
| Ledger/NAV settlement | none on rejection |
| Source symbol | `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, `#sellSpotLot` |
| Evidence | source-verified |

## Trace

- `IGNORED_SALE_PRICE_ARGS` enumerates price-like aliases (`markets.ts:156-168`).
- `sell_spot` returns `INVALID_SALE` with `rejectionCode: CALLER_PRICING_IGNORED`
  before any cash moves (`markets-tool-sell-spot.ts:247-259`).
- Even if a price reaches `sellSpotLot`, it is capped at twice the authoritative
  grade-adjusted quote and sample-grade lots always settle at the engine quote
  (`markets.ts:942-949`).
- Limit-order fills execute at `quoteCents`, never the caller's limit
  (`market-system.ts:1628-1685`).

One inconsistency: `marketPriceForLot` silently returns `0` on a unit mismatch
(`markets.ts:586-593`) whereas `spotQuoteForLot` throws a typed error
(`markets.ts:778-781`). See `findings-and-fixes.md#F01-4`.
