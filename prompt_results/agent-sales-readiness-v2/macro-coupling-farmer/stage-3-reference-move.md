# Stage 3 - Reference move

Does `commodityReferenceMovePct` compute a seeded move from the actual evening
close?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Helper | `(market - base)/base * 100`, guarded | `src/farmbench/engine/input-market.ts:99-112` |
| Market close | `stepMarketPrices` writes `pricesCents` on the evening phase | `src/farmbench/engine/markets.ts:498-572` |
| Close idempotency | `lastClose` guard | `markets.ts:511-514` |
| Profile base | `priceProfiles[crop].basePriceCents` | `markets.ts:62-74`, `:535-560` |
| Purchase caller | corn price vs corn profile base | `input-market.ts:762-769` |
| Quote-tool caller | same | `src/farmbench/tools/registry/markets.ts:1897-1904` |
| Machinery caller | same | `src/farmbench/engine/machinery.ts:1348-1354` |

## Trace

Each caller reads `state.market.pricesCents['corn']` and
`state.market.priceProfiles['corn'].basePriceCents` and computes the percent
deviation. The price is the recorded evening close, stepped once per day.

## What works

- The reference move is state-derived from the real close, not caller input.
- Non-positive/missing values return 0 rather than throwing.

## What is missing

- Only corn is used as the benchmark; there is no per-input commodity reference
  (see findings MC-3). The move is a single scalar shared by every index.

## Fix

Pass the relevant commodity id per price index (e.g. feed -> feed grain) into
`commodityReferenceMovePct`, defaulting to corn.

## Evidence class

source-verified.
