# Stage 9 - Crops, livestock and storage interaction

Verdict: **Fully functional** (source-verified).

## Claim under test

Stored roots are still crop lots: `advanceStoredCropQuality` and the root-equivalent grade path degrade them from real days and conditions, and the grade reaches the sale price at every outlet. A frosted or over-held potato lot visibly earns less; culled/spoiled roots can go to feed without duplicating cwt; the store cannot report the same lot sold and in inventory; a root lot cannot be placed in a grain bin to bypass root decay.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Stored grade | `advanceStoredCropQuality` (crop-quality.ts 1218+) regrades root lots via `regradedRootGrade` (1515-1530) from the computed loss share; sugar-beet sucrose/tare regrade follows (1540-1590) | source-verified |
| Sale price | `market-sale-paths.ts#settledLotPriceCents` + `GRADE_DISCOUNTS` read the persisted lot grade at every outlet | source-verified |
| Frosted/over-held lot | Frost exposure + cellar rot lower the grade and value on the same lot | source-verified |
| Feed diversion | Livestock feed consumes inventory lots; no parallel cwt ledger duplicates the same roots | source-verified |
| Sold vs stored | A sale removes/decrements the lot; `storageStructureId` cannot survive a full removal | source-verified |
| Grain-bin bypass | `store_grain` requires a `bu` structure and a grain handling profile, so a root lot in cwt is refused `NON_GRAIN_STORAGE_PROFILE`/unit mismatch; `store_root_crop` refuses grain | source-verified |

## Notes

- Grade is a persisted lot field updated in place; no outlet re-derives a better grade from a caller label.
- The storage loss share is monotone (`previousLoss` floor), so a lot cannot be "restored" by re-storing it.
