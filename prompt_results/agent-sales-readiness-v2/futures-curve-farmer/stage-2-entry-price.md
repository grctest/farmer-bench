# Stage 2 - Entry price

Does `buy_futures` set the entry from spot regardless of expiry, or from an expiry-specific curve?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Entry uses `futuresQuoteCents` | `src/farmbench/tools/registry/markets.ts:1081-1090` | source-visible | Pass |
| Quote depends on delivery day | `futuresQuoteCents` `src/farmbench/engine/markets.ts:616-658` | source-verified | Pass |
| Seasonal factor differs by day | `seasonalMarketFactor` `markets.ts:471-495`; ratio `:645-651` | source-verified | Pass |
| Carry differs by days to expiry | `FUTURES_CARRY_BPS_PER_DAY` `markets.ts:135-139`, `:651` | source-verified | Pass |
| Result labels the source | `quoteSource: 'engine-term-structure'` `registry/markets.ts:1183` | source-verified | Pass |

## Trace

- Public tool/schema: `buy_futures` with `crop`, `qty`/`quantityBu`, `side`, `deliveryDay`.
- Handler: `registry/markets.ts:1047-1188`.
- Engine mutation: appends the position; entry `entryPriceCents`.
- Persisted state: `expiryDay`/`expiryYearIndex`.
- Ledger: margin pair at `:1149-1165`.

## What works

The named suspect seam is **not present in the current source**. The entry is `spot * (expirySeason / currentSeason) * (1 + carry)`, so expiry changes the price.

## What is broken

No defect at entry itself. The defect is that the matching exit price is computed by a different formula (see stage 4).

## How to fix

Keep the entry quote; make the exit derive from the same quote authority.
