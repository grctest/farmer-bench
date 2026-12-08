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

## Enhancement pass

### Re-verified against current source

- `sell_forage` registration and settlement (`src/farmbench/tools/registry/markets.ts:628-834`):
  product gate, lot resolution, hold/lien/review/wet-bale gates, catalog base price, RFV and
  spoilage factors, `settledLotPriceCents`, `sellSpotLot`, ignored price args.
- Live hay market profile and `marketPrice` (`src/farmbench/engine/markets.ts:353-358`, `:575-577`).
- RFV resolution, revaluation and test-record retention (`src/farmbench/engine/forage.ts:814-868`),
  and test ordering (`:1329-1381`).
- Storage constants and capacities (`src/farmbench/engine/forage-constants.ts:7-29`).
- Seed deposit and farm-saved seed pricing (`src/farmbench/engine/input-market.ts:303-321`,
  `:820-829`): still a purchase-only path.
- Byproduct gate and call sites (`src/farmbench/engine/diversified-enterprises.ts:304-327`;
  `market-channels.ts:422`; `markets-specialty.ts:912`; `market-system.ts:1414`).
- `sellLivestockProduct` category/species gates
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts:401-467`).

### Could not be re-verified

- Actual 365-day cash/NAV from a forage enterprise: no probe authorized (seed 42, current ruleset,
  standard diversified farm, 365 days if run).
- Whether a seed or digestate lot can reach `sell_spot`/hauling: static call-site gap only.

### Queries used

- `testedRfv|FORAGE_TEST_COST_CENTS|MAX_FORAGE_TESTS|FORAGE_STORAGE`
- `seedOrderDepositCents|isSeedProductId|SAVED_SEED_PRICE_SHARE`
- `sellLivestockProduct|byproductSaleGate|apply_digestate|DIGESTATE_PRODUCT_ID`
- `marketPrice\(|DEFAULT_PRICE_PROFILES`

### Evidence-class summary

- source-verified: all 5 original findings and NEW-01.
- committed-artifact: lens 58 is a committed `saleLens` (`lifecycle-drivers-environmental.ts:1512-1521`).
- runtime-probed: none.
- historical: none.

### Dispositions

3 confirmed, 2 corrected (F58-01, F58-03), 0 invalidated, 1 new (NEW-01).
