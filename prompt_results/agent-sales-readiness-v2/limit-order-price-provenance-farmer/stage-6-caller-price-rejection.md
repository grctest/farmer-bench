# Stage 6 - Caller-price rejection

Is a caller-supplied limit or base price rejected in favour of the engine quote?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Limit price is only a crossing threshold | `src/farmbench/engine/market-system.ts:1540-1546`, `:1628-1635` | source-verified | Pass |
| Executed price is the engine quote | `market-system.ts:1604-1608`, `:1660-1665` | source-verified | Pass |
| A forged limit cannot mint cash | `quoteCents >= limitCents` only | source-verified | Pass |
| Spot caller prices are capped | `spotQuoteForLot` `src/farmbench/engine/markets.ts:15` (doc) | source-verified | Pass |
| Placement echoes a caller price as a limit | `src/farmbench/tools/registry/markets.ts:377`, `:387-393` | source-verified | Legitimate |

## Trace

- The caller's `priceCents` is persisted as `amountCents` and compared with the quote.
- The sale uses `quoteCents`, never `limitCents`.
- No caller value can set the base price: `createMarketState` takes it from scenario/catalog, not from tool args.

## What works

The limit cannot become the sale price; a too-high limit simply does not fill and a crossing limit fills at the (possibly better) engine quote.

## What is broken

No defect found. (The absence of a cap on the limit value is harmless because it is only a threshold.)

## How to fix

Nothing.
