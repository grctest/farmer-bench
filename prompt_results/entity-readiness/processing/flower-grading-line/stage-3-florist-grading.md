# Stage 3 — Grading into florist a/b/c/cull

Verifies grade is derived from persisted quality, ordered and non-forgeable.

| Claim | Evidence | Class |
|---|---|---|
| Deterministic state-derived grade | `engine/flower-quality.ts#flowerHarvestGrade:53-65`: stress ≥88 a, ≥72 b, ≥50 c, else cull | source-verified |
| Grade persisted on output | graded lot `grade: flowerLot ? (lot.grade ?? storageQuality?.flowerQuality?.grade ?? 'florist_c') : profile.grade` (`postharvest.ts:494-496`) | source-verified |
| Value-added preserves grade | `processValueAddedBatch` copies source `grade` and `storageQuality` for flower lots (`value-added-processing.ts:756-764`) | source-verified |
| No caller override | handlers pass only ids (`crop-animal-expansion.ts:104-111`, `value-added-processing.ts:50-59`); grader reads no caller grade key | source-verified |
| Ordered ladder | `GRADE_DISCOUNTS` a=0 < b=0.08 < c=0.22; `FLOWER_GRADES` order used by `advanceFlowerQuality` | source-verified |
| Cull not barred from sale | 0.65 haircut only — FG-01 | source-verified |

**Trace:** `evaluateFlowerQuality` at harvest → `FlowerQualityState.grade` on lot → `processHarvestLot` graded lot → `settledLotPriceCents` grade discount → sale.
**Verdict:** PASS for grade derivation; FG-01 concerns stage 6/11.
