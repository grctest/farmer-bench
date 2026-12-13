# Stage 1 - Position authority

Contracts, quantity and entry price come from state and catalog, never a caller
price.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Open tool | `buy_futures` (markets, `M/A/E`) | source-verified `src/farmbench/tools/registry/markets.ts:1113-1260` |
| Crop gate | flower crops refused (bushel-only) | source-verified `markets.ts:1121-1126`, `src/farmbench/engine/market-sale-paths.ts:283-320` |
| Entry price | `futuresQuoteCents(market, crop, deliveryDay, ...)` engine term structure | source-verified `markets.ts:1144-1153` |
| Caller price | no price argument is read | source-verified `markets.ts:1119-1174` |
| Quantity | caller-chosen bushels (validated positive) | source-verified `markets.ts:1161-1168` |
| Side | `long` default, `short` allowed | source-verified `markets.ts:1169-1173` |
| Initial margin | 8% of engine notional | source-verified `markets.ts:127`, `:1174-1178` |
| Position record | id, crop, expiry, quantity, side, entry price, margin persisted | source-verified `markets.ts:1200-1215`, `:1246-1252` |
| Margin posting | margin debit / cash credit plus exchange fee | source-verified `markets.ts:1217-1240` |
| Existing position list | id sequence from current positions | source-verified `markets.ts:1202` |

## Trace

`buy_futures` -> crop gate -> engine term-structure quote (`futuresQuoteCents`)
-> notional and 8% margin from that quote -> cash/fee gate -> margin and fee
ledger postings -> `FuturesPosition` appended to `state.market.positions` with a
unique id.

## Gates

- Exposed: **pass** - registered, provider-visible.
- Reachable: **pass** - cash for margin plus fee.
- Executed: **pass** - real ledger postings and persisted position.
- Effective: **pass** - the caller cannot set the entry price; the mark and
  floor later read this engine price.
- Observable: **pass** - the result returns the position and quote source.
- Durable: **pass** - positions persist on `state.market`.
