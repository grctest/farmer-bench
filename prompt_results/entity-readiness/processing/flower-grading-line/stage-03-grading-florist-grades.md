# Stage 3 — Grading into florist_a / florist_b / florist_c / cull

**Verdict: Partial (High FG-02).** Evidence: **source-verified**.

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Grade ladder | `FLOWER_GRADES = ['florist_a','florist_b','florist_c','cull']`, strictly ordered; `GRADE_DISCOUNTS` 0 / 0.08 / 0.22 / 0.65. | `flower-contract.ts#FLOWER_GRADES` (`:33-39`); `grade-discounts.ts#GRADE_DISCOUNTS` (`:60-67`) | source-verified |
| Grade derivation at harvest | `evaluateFlowerQuality` → `flowerHarvestGrade` scores persisted stand health (cumulative quality, infection, hail, frost, water stress, delayed days, flowering hot days) at 88/72/50 thresholds. | `flower-quality.ts#flowerHarvestGrade` (`:56-80`), `#evaluateFlowerQuality` (`:85-130`); harvest stamping `crop-quality.ts#harvestQualityOverlay` (`:920-959`) | source-verified |
| Grade at the grading bench | **Copied**, not derived: `grade: flowerLot ? (lot.grade ?? lot.storageQuality?.flowerQuality?.grade ?? 'florist_c') : postharvestProduceGrade(...)`. No stem-length/bloom/damage re-grade at the bench. | `postharvest.ts#processHarvestLot` (`:639-651`) | source-verified |
| Cull handling | `isFlowerLot` tests crop id / handling class **only**; a cull lot is accepted by the bench, gets the 15% premium and a `cull` grade. Value-added tool layer does refuse cull via disposal. | `flower-contract.ts#isFlowerLot` (`:74-82`); `postharvest.ts:549-552, 617-626`; `tools/registry/value-added-processing.ts:64-80` | source-verified |
| Caller override | No grade argument on `process_harvest_lot` or `process_value_added_batch`; sale paths read `persistedFlowerSaleGrade`. | tool schemas; `flower-quality.ts#persistedFlowerSaleGrade` (`:235-250`) | source-verified |
| Persistence | Grade stamped on graded/processed lot; nightly decay updates `lot.grade` from the flower snapshot. | `postharvest.ts:649-651`; `crop-quality.ts:1350-1363` | source-verified |
| Cull as premium grade | Barred at sale: `grade === CULL_GRADE && !isCullChannel(channel)` → refusal/disposal. | `tools/registry/market-channels.ts:667-682` | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Grade function reads persisted stem quality at the line | **No** (copies harvest grade) | `postharvest.ts:649-651` |
| Deterministic a/b/c/cull assignment | Yes at harvest | `flower-quality.ts:56-80` |
| a/b/c strictly ordered; cull haircut 0.65 | Yes | `grade-discounts.ts:60-67` |
| Cull unsellable as premium | Yes at outlets | `market-channels.ts:673` |
| No caller label override | Yes | tool schemas + `persistedFlowerSaleGrade` |
| Bench refuses cull intake | **No** (premium applied to cull) | `postharvest.ts:549-552` |

**Fix:** FG-02 — add a `gradeFlowerBunchAtLine(lot, profile)` helper in `postharvest.ts` that re-derives the grade from the persisted `storageQuality.flowerQuality` stem/bloom/damage/turgor snapshot and returns `NO_PREMIUM_FOR_CULL` for `cull`, replacing the copy at `:649-651`; keep `persistedFlowerSaleGrade` as the outlet authority.
