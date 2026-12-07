# Verification

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365 days. No dispatcher probe was authorized,
so runtime behaviour is **not re-probed**.

## Evidence classes

- source-verified: read with `file:line`.
- committed-artifact: not used.
- runtime-probed: none.
- historical: none.

## Verified (source)

- `sell_forage` is registered once (`src/farmbench/tools/registry/markets.ts:631`) and settles
  through `sellSpotLot` (`markets.ts:800-810`).
- RFV is resolved at Night and written to the inventory lot (`src/farmbench/engine/forage.ts:814-844`);
  the sale reads `testedRfv` (`markets.ts:733`).
- Seed is buy-only: `seedOrderDepositCents` is only consumed by the order quote
  (`src/farmbench/engine/input-market.ts:1010`) and `byproductSaleGate` refuses seed
  (`src/farmbench/engine/diversified-enterprises.ts:310-317`).
- `sellLivestockProduct` accepts only catalog livestock products
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts:448-463`); no byproduct branch.
- Scripted forage sale is a single hay sale (`src/farmbench/runner/scripted.ts:1285-1304`).

## Not verified

- Actual 365-day cash/NAV from a forage enterprise.
- Whether a seed lot can reach `sell_spot` (the gate is absent there, but I found no reachable seed
  inventory lot in the spot path).

## rg patterns

- `sell_forage|FORAGE_STORAGE|sellLivestockProduct|seedOrderDepositCents|rfv|RFV`
- `byproductSaleGate|byproduct|isSeedProductId`
- `settledLotPriceCents|spotQuoteForLot`
