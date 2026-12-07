# Stage 7 - Caller-price rejection

Is a caller-supplied curve price rejected in favour of the engine quote?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| `buy_futures` never reads a price arg | `src/farmbench/tools/registry/markets.ts:1056-1109` | source-verified | Pass |
| `close_position` never reads a price arg | `registry/markets.ts:1199-1221` | source-verified | Pass |
| `roll_futures` prices both legs | `advanced-systems.ts:1226-1239` | source-verified | Pass |
| Ignored aliases are enumerated | `IGNORED_SALE_PRICE_ARGS` `src/farmbench/engine/markets.ts:151-168` | source-verified | Pass |
| Attempts are echoed back | `buy_futures`/`close_position` result data | source-verified | Fail |

## Trace

- Only `crop`, `deliveryDay`, `qty`/`quantityBu`, `side`, `positionId` are read.
- The curve read is pure: it cannot mutate prices from the argument.

## What works

No caller value can set an entry, exit or roll price; the engine quote is authoritative.

## What is broken

A caller-supplied `priceCents`/`markCents` is silently ignored with no `ignoredArgs` feedback (unlike `open_option`/`settle_option`).

## How to fix

Return `ignoredArgs` in all futures handlers, filtered from `IGNORED_SALE_PRICE_ARGS`.

Positive regression: `buy_futures` with `markCents` returns `ignoredArgs: ['markCents']`. Negative regression: a plain call returns `[]`.
