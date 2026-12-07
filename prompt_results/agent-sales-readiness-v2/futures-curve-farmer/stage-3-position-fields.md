# Stage 3 - Position fields

Does `FuturesPosition` store an expiry that settlement can distinguish?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Expiry day/year are stored | `FuturesPosition` `src/farmbench/engine/markets.ts:101-122` | source-verified | Pass |
| Expiry is set from the trade | `src/farmbench/tools/registry/markets.ts:1123-1148` | source-verified | Pass |
| Expiry settlement filters on it | `settleExpiredFutures` `src/farmbench/engine/market-system.ts:1763-1773` | source-verified | Pass |
| Marks use remaining time to expiry | `futuresMarkPriceCents` `markets.ts:680-692` | source-verified | Pass |
| Roll rewrites the expiry | `src/farmbench/tools/registry/advanced-systems.ts:1290-1302` | source-verified | Pass |

## Trace

- `expiryDay` is 1..365 and `expiryYearIndex` is the crop-year index; both are persisted.
- `futuresMarkPriceCents` computes `remaining = (expiryYear - year) * 365 + expiryDay - day`.
- Expiry settlement compares `expiryYearIndex` then `day >= expiryDay`.

## What works

The expiry is a first-class persisted field used by marks, settlement and roll.

## What is broken

No defect found: a contract cannot be confused with a spot position because the expiry is always present.

## How to fix

Nothing.
