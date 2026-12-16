# Stage 6 - Sale

Verdict: **Fully functional**.

Goal: `sell_spot` (evening) and any registered direct/specialty channel for the lot, with delivery requirements, grade/storage-adjusted price, root quantity/value consumption, freight, lien/withdrawal gates and one cash posting. `sell_product` is not used for crop lots.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`), evening phase | source-verified |
| Engine | `sellSpotLot` (`src/farmbench/engine/markets.ts`) by lot id | source-verified |
| Pricing | `settledLotPriceCents` (`market-sale-paths.ts`) and `gradeDiscountFromPriceCents` - engine grade-adjusted quote; caller price ignored | source-verified |
| Root units | unit-aware sale precision (mass allows fractions; discrete stays whole) | source-verified |
| Redirect | raw crop reaching `sell_product` gets a unit-aware redirect, not `NOT_FOUND` (`cropSaleRedirectFor`) | source-verified |
| Lien | `lienSaleGuard` before settlement | source-verified |
| Withdrawal/safety | shared lot gate (`sharedOutletLotBlock`) | source-verified |
| Freight/elevator | haul/settle only for bushel lots; roots use spot/direct | source-verified |
| Cash | one balanced posting; lot consumed | source-verified |

## Gate Results

All applicable gates pass.

No findings at this stage.
