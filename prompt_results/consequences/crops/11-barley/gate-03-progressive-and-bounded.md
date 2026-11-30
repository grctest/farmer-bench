# Gate 3 — Progressive and bounded (barley)

Protein drift, shatter, shrink, bin spoilage and DON risk worsen under explicit clamps and integer bushels.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Protein band | 9–12.5% acceptance band in source | src/farmbench/engine/crop-nutrients.ts#maltingBarleyQuality (source-verified, band documented at call site) |
| Protein response | Bounded N→protein response surface | src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen (source-verified) |
| Heat loss | Flowering-heat factor bounded | src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor (source-verified) |
| Germination decay | Per-30-day decay helper bounded | src/farmbench/engine/crop-quality.ts#germinationDecayPctPer30Days (source-verified) |
| DON risk bound | Adjusted risk bounded | src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk (source-verified) |
| Shrink bound | Night shrink bounded | src/farmbench/engine/drying.ts#grainNightShrinkLoss (source-verified) |
| Bin spoilage bound | Spoilage bushels bounded | src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu (source-verified) |
| Heating bound | Heating risk 0–1 | src/farmbench/engine/storage-logistics.ts#siloHeatingRisk (source-verified) |
| Grade clamp | Stored-grade recompute clamped | src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays (source-verified) |
| Integer settlement | Integer cents/bushels | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |

Verdict: **Pass** — degradation is progressive, clamped and integer-settled.
Evidence class: **source-verified**.
