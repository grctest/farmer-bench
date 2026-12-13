# Stage 6 - Sales

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Both outputs: forage/hay and livestock products (plus honey for the bee pair).

## Evidence matrix

| Gate | Result | Path | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `sell_forage` | sells a forage lot at catalog-backed value | `tools/registry-work-order-forage.ts#forageToolEntries` | source-verified |
| Exposed | Pass | `sell_spot` | grain spot sale with market quote, caller price ignored | `tools/registry/markets.ts`; `engine/markets.ts#sellSpotLot` | source-verified |
| Exposed | Pass | `sell_product` | livestock products (milk, eggs, wool, honey, pork...) at catalog price | `tools/registry/markets.ts:900-949`; `registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Exposed | Pass | `sell_bulk_lot` | bulk kg feed/manure lot at catalog price, caller price overrides ignored | `tools/registry/manure.ts:920-940` | source-verified |
| Effective | Pass | lot identity | each sale consumes one named lot through `consumeInventoryQuantity`; no cross-product relabel (the daily-collect bucket rule) | `registry-livestock.ts:1230-1251`; `engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified |
| Effective | Pass | withdrawal gate | livestock product sales read the herd withdrawal chain; milk holds and clinical sickness block before cash | `registry-livestock-sales.ts:477-...`; `engine/livestock-health.ts#checkLivestockSaleAllowed` | source-verified |
| Effective | Pass | lien gate | a pledged lot needs a release at every outlet (`SALE_REQUIRES_LIEN_RELEASE`) | `engine/lender.ts#lienSaleGuard` | source-verified |
| Effective | Pass | quality gate | crop lots settle through `settledLotPriceCents` with persisted quality; refused grades pay zero | `engine/market-sale-paths.ts#settledLotPriceCents`; `#saleRefusalFor` | source-verified |
| Effective | Pass | caller price rejection | `sell_product` refuses a caller price (`INVALID_SALE`, `market-sale-paths`), `sell_spot` ignores price marks, `sell_bulk_lot` ignores overrides | `registry-livestock-sales.ts:518-531` | source-verified |
| Settled | Pass | cash and ledger | each sale posts one balanced entry and derives cash from the journal | `engine/ledger.ts#postLedgerEntry` | source-verified |
| Observable | Pass | receipts | sales return lot id, quantity, price basis, revenue and ignored args | `registry-livestock-sales.ts:...`; `markets.ts:915-948` | source-verified |

## Notes

- The two enterprises settle through separate lots and separate outlets, with one shared gate chain; a herd withdrawal cannot be laundered by selling hay, and a hay lien cannot block a herd sale.
- Nothing was executed.
