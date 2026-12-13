# Stage 6 - Sale

Selling hay or silage through `sell_forage` (not `sell_spot`), with lot selection, RFV adjustment, lien and hold gates. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `sell_forage` registered once in the markets group (order 51.9, `M/A/E`) | `src/farmbench/tools/registry/markets.ts:686-693` | source-verified | Pass |
| Product gate | Only `hay` or `silage` accepted; anything else returns `VALIDATION_ERROR` with the reason | `markets.ts:696-703` | source-verified | Pass |
| Lot selection | Chooses by `lotId`/`inventoryLotId`, else the first positive lot with the matching product; a mismatched product or short quantity returns `INVENTORY_SHORT` | `markets.ts:720-736` | source-verified | Pass |
| Quantity units | Quantity is kilograms (`quantityKg` or `quantity`), matching the kg hay/silage lots | `markets.ts:704-713` | source-verified | Pass |
| Price | Catalog product base price, scaled by tested RFV (clamped 0.6..1.2) and spoilage share, then by the settlement stage; caller price keys are echoed in `ignoredArgs` and never read | `markets.ts:784-812,884-892`; `#settledLotPriceCents` | source-verified | Pass |
| Certification | Certification coverage and premium resolve from the lot's **persisted** `storageQuality.cropId` when present; a conflicting caller `cropId` is echoed in `ignoredArgs` | `markets.ts:829-852` | source-verified | Pass (prior F23-01 resolved) |
| Hold gates | Lot consumption block (withdrawal/hold/traceability) and wet-bale combustion risk are checked before any sale | `markets.ts:737-751,776-783`; `#lotConsumptionBlock`; `#forageLotSaleBlockReason` | source-verified | Pass |
| Lien gate | `lienSaleGuard` over program applications; a blocked sale writes the covenant marker and returns `SALE_REQUIRES_LIEN_RELEASE` | `markets.ts:752-762`; `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified | Pass |
| Inventory consumption | Settlement goes through `sellSpotLot`, which consumes the sold quantity and posts one balanced cash entry; no second feed ledger is invented | `markets.ts:857-872`; `src/farmbench/engine/market-sale-paths.ts#sellSpotLot`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified | Pass |
| Rejections | Specific codes (`INVENTORY_SHORT`, hold code, `SALE_REQUIRES_LIEN_RELEASE`, `WET_BALING_COMBUSTION_RISK`) with unchanged state | `markets.ts:731-783` | source-verified | Pass |
| Observable | Result reports product, lot id, kg, price/kg, revenue and certification premium; entries link to farm records | `markets.ts:873-893` | source-verified | Pass |

## Notes

- The prior High finding F23-01 is **resolved in current source**: provenance is preferred over the caller crop, and the caller value is disclosed. The prompt's "still open" note is stale (committed-artifact lead contradicted by source).
- `sell_spot` is not the hay outlet; the raw-crop redirect steers bushel-only lots elsewhere, and hay sells through `sell_forage` (source-verified).
