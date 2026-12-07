# Stage 2 - Position shape

Does `FuturesPosition` carry quantity, entry price and margin fields that settlement reads?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Position carries qty, entry, margin, expiry | `FuturesPosition` `src/farmbench/engine/markets.ts:101-122` | source-verified | Pass |
| Settlement reads margin | `futuresSettlementEntries(position.marginCents, ...)` `src/farmbench/engine/market-system.ts:1280`, `:1815`; `src/farmbench/tools/registry/markets.ts:1228-1231` | source-verified | Pass |
| Settlement reads entry price and expiry | `futuresMarkPriceCents` `src/farmbench/engine/markets.ts:664-693` | source-verified | Pass |
| Margin-call fields are persisted | `marginCallDeadlineDay`, `marginCallYearIndex` `markets.ts:118-121` | source-verified | Pass |
| Position stores last mark | `markCents`, `unrealizedCents`, `lastMarkDay` `markets.ts:110-117` | source-verified | Pass |

## Trace

- Shape: `id`, `crop`, `expiryDay`, `expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents`, `marginCents`, optional mark/unrealized/last-mark and margin-call fields.
- Handler: `buy_futures` constructs the record at `src/farmbench/tools/registry/markets.ts:1135-1148`.
- Engine mutation: `markFuturesToMarket` writes mark fields (`market-system.ts:1725-1756`); `enforceFuturesMaintenance` writes/clears call fields (`:1219-1314`).
- Settlement: close (`registry/markets.ts:1216-1231`), expiry (`market-system.ts:1800-1816`), liquidation (`:1280`), roll (`registry/advanced-systems.ts:1247-1302`).

## What works

Every field settlement needs is on the persisted position; there is no hidden per-position side table.

## What is broken

No shape defect found. The mark fields are optional and are re-derived when absent, which is safe.

## How to fix

Nothing required for shape. Keep the optional fields optional so older snapshots migrate by re-derivation.
