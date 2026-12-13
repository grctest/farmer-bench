# Stage 6 - Sale

Selling stored root lots through `sell_spot` and any registered direct/specialty path, with root units, grade/storage-adjusted price, freight, lien/withdrawal gates and cash posting. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `sell_spot` registered once in `markets-tool-sell-spot.ts#sellSpotToolEntries`; direct/specialty channels are separate registered entries in the markets groups | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | Pass |
| Phase | Spot sale is `M/A/E`; evening-only settlement paths (collections, deferred pay) are handled by the market tick, not by the sale tool | registry entry; `src/farmbench/engine/market-system.ts#settleDueForwardContracts` | source-verified | Pass |
| Lot selection | Resolves the lot by id or product and refuses a mismatched or short lot | `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified | Pass |
| Price | Settlement uses `settledLotPriceCents` with grade discount `gradeDiscountFromPriceCents`; caller price keys are ignored/echoed, never read | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents` | source-verified | Pass |
| Grade/storage adjustment | Lot grade, storage loss and quality pricing inputs feed the settlement price; storage loss is the persisted cumulative share from the single root writer | `market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified | Pass |
| Quantity/value consumption | Settlement consumes the sold root quantity (weight unit) and posts one balanced cash entry; no separate root unit conversion | `markets.ts#sellSpotLot`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified | Pass |
| Delivery | Channel delivery requirements/slots are validated by the sale path; a missed window is a specific rejection | `markets.ts#sellSpotLot`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | source-verified | Pass |
| Lien/withdrawal | `lienSaleGuard` blocks a liened lot; lot consumption block enforces withdrawal/REI/hold/traceability | `src/farmbench/engine/lender.ts#lienSaleGuard`; `#lotConsumptionBlock` | source-verified | Pass |
| Cash posting | `finance.cashCents` is refreshed from the ledger after the sale; the posting is once per call | `markets.ts#sellSpotLot` | source-verified | Pass |
| Direct/specialty | Direct and specialty channel tools enforce the same lot gates and price authority as spot; raw crop lots are not sellable through `sell_product` | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`; `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | source-verified | Pass |
| Rejections | Specific codes for unknown/short lot, lien, hold, delivery; state unchanged | `markets.ts#sellSpotLot` | source-verified | Pass |

## Notes

- Freight/handling is charged by the elevator/haul path, not by the spot handler; a root seller using direct channels pays the channel's own schedule (source-verified separation).
- Root lots remain in weight units at sale; no bushel-equivalent is written to value.
