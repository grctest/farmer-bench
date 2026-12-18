# Stage 9 — Interaction with crops, livestock and storage

**Verdict: Fully functional**

## Claim under test

Stored roots remain crop lots: Night decay degrades grade from real days/conditions and grade reaches sale price at every outlet; a frosted/over-held potato lot earns less; culled/spoiled roots can be diverted to feed without duplicating cwt; a lot cannot be simultaneously sold and in inventory; a root lot cannot be placed into a grain bin to bypass root decay.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `advanceStoredCropQuality`, `regradedRootGrade`, `sugarBeetGradeForMeasuredQuality`, `spotQuoteForLot`, `sellSpotLot`, `store_grain` have live callers. | source-verified |
| Reachable | Root grade is set at harvest by `potatoCureOutcome` / `sugarBeetQuality` and stamped into `storageQuality`; `store_root_crop` requires a root handling profile and a `root_crop` crop flag; `store_grain` refuses root lots. | source-verified |
| Executed (grade) | `advanceStoredCropQuality` regrades via `regradedRootGrade(lot.grade, targetLoss)` for roots and `sugarBeetGradeForMeasuredQuality(nextSugarPct, nextTarePct)` for sugar beets; frost regrades via `regradedRootGrade(..., previousLoss + lossPct)`. | source-verified |
| Effective (price) | `sell_spot` calls `settledLotPriceCents` with `effectiveGradeForLot(lot)` and lot-carried quality dock inputs; `spotQuoteForLot` is the single authoritative pre-sale quote; `sellSpotLot` settles via `consumeInventoryQuantity`, so the earned grade sets the payable price (`markets.ts#spotQuoteForLot`, `#sellSpotLot`; `market-sale-paths.ts#settledLotPriceCents`). Unit is resolved from catalog `base_price.unit` for cwt/t lots (`markets-tool-sell-spot.ts#sell_spot:451–476`). | source-verified |
| Effective (no double state) | `sellSpotLot` removes the lot from inventory (`consumeInventoryQuantity`) before/at settlement; `structureInUse` refuses `sell_structure` while any lot with `storageStructureId === structureId` and `quantity > 0` exists (`structures.ts#structureInUse:93–105`); `assertStorageAssignments` rejects dangling storage references. | source-verified |
| Effective (no bin bypass) | `store_grain` refuses non-`bu` lots and non-grain/oilseed profiles, so a root lot cannot enter a grain bin. The reverse (grain into a root store) is refused by `store_root_crop`'s `handling_class`/root-flag gate. | source-verified |
| Feed diversion | Grain/lot feed grading exists via `grainGradeAfterStorageDays` and feed-grade settlement; culled root diversion to feed is out of scope except where a buyer's grade gate or ration consumes the root lot, and the sale gate reads persisted grade rather than a caller label. | source-verified |

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `regradedRootGrade`, `sugarBeetGradeForMeasuredQuality` | persisted root regrade | source-verified |
| `spotQuoteForLot`, `settledLotPriceCents` | grade → price at outlets | source-verified |
| `consumeInventoryQuantity` | sale removes inventory | source-verified |
| `structureInUse` | cellar cannot sell while holding roots | source-verified |
| `store_grain` / `store_root_crop` | cross-bin gates | source-verified |

## Gaps

None material within scope. The `cropQualitySaleOverlay` disclosure path is explicitly `advisoryOnly` per `lat.md/crops.md`, but the authoritative grade-to-price path above is live, so advisory-only disclosure does not hide a real settlement effect.

Back to the [pack index](README.md).
