# Stage 3 — Wet-ground compaction uplift

Working wet soil must raise compaction and drag yield.

**Design intent:** `lat.md/crops.md#Soil` and `#Planting timing and weather losses` describe compaction damage; `lat.md/land-water.md#Drainage` covers wet trafficability.

**What works (source-verified):** the work-order path applies real implement weight and tyre pressure: `crop-completion.ts:1075-1103` resolves stamped/catalog/fallback weight and calls `compactionUplift({ implementWeightKg, tyrePressureKpa, trafficLaneId, saturation })`; the result feeds `field.compaction` and the wetness bump (`:1104-1109`). `soil.ts#isTrafficable` gates wet work.

**What is broken (source-verified, Medium):** the harvest-time grading path still calls `compactionUplift` with only `saturation` and `waterFilledPoreSpace` (`soil-grading.ts:440-446`), and `SoilGradingQualityInput` (`:417-430`) has no weight/tyre-pressure fields. So already-smeared ground adds only the small WFPS uplift at harvest, while the real implement damage is priced on the work-order side (F-2). **Fix:** add `implementWeightKg`/`tyrePressureKpa` to `SoilGradingQualityInput` and pass them from the harvest caller, or align the WFPS threshold with the trafficability band and label the term accordingly.

**Verdict:** wet-work compaction is live on work orders; harvest grading lacks implement physics.
