# Stage 6 - Decay-to-price

**Verdict: Fully functional.**

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Persisted grade resolution | `persistedFlowerSaleGrade` prefers stamped lot grade then snapshot, floors to cull - `src/farmbench/engine/flower-quality.ts:232-255` (source-verified) |
| Florist settlement | Uses `effectiveSaleGrade` = cull when `flowerLotHoldingFailed`, else persisted grade - `src/farmbench/engine/flower-enterprise.ts:308-366` (source-verified) |
| Grade discounts | `GRADE_DISCOUNTS` has `florist_a 0`, `florist_b 0.08`, `florist_c 0.22`, `cull 0.65` - `src/farmbench/engine/grade-discounts.ts:57-63` (source-verified) |
| Price helper | `settledLotPriceCents` consumes grade - `src/farmbench/engine/market-sale-paths.ts:474+` (source-verified) |
| Caller cannot override | Lot-carried quality truth overrides passed label - `market-sale-paths.ts:477-500` (source-verified) |
| Cull not sold as A | Cull-only inventory returns `QUALITY_REFUSED` - `flower-enterprise.ts:317-329` (source-verified) |

## Trace

Night decay writes grade -> florist settlement reads the persisted grade (never a
caller label) -> `settledLotPriceCents` applies the florist haircut -> cash. A
warm/failed-held lot therefore prices lower (or is refused to the cull channel).
Caveat: an *unstored* lot is treated as unheld, not failed (see Stage 8).
