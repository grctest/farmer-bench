# Stage 7 — Caller-price rejection

Gate: **Fully functional**.

Is any caller-supplied bid price rejected in favour of the engine-derived
quote?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `sell_spot`, `place_limit_order`, limit fills |
| Handler | `sell_spot` rejects price aliases (`markets-tool-sell-spot.ts:247-259`) |
| Engine mutation | none on rejection |
| Scheduler/Night caller | fill at engine quote (`market-system.ts:1604-1635`) |
| Persisted state | none on rejection |
| Observation/alert | `CALLER_PRICING_IGNORED` |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` |
| Evidence | source-verified |

## Trace

`IGNORED_SALE_PRICE_ARGS` (`markets.ts:156-168`) is rejected by `sell_spot`
before cash moves. `place_limit_order` accepts `priceCents` only as the crossing
threshold (`PRICE_ARGS_USED_BY_TOOL`, `input-schema-fallbacks.ts:367`); the fill
uses the engine quote (`market-system.ts:1628-1635`). `sellSpotLot` additionally
caps caller prices at 2× the authoritative quote (`markets.ts:942-949`).
