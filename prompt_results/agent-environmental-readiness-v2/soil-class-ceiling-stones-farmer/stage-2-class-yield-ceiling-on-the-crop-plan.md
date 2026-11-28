# Stage 2 — Class yield ceiling on the crop plan

The class cap must apply to real settled yields rather than documentation only.

**Design intent:** `lat.md/enterprise-economics.md#Varieties and soil grading` says soil class caps yield; `lat.md/crops.md#Yield and harvest` defines settlement.

**What works (source-verified):** `soilClassYieldMultiplier` (`soil-grading.ts`) is called inside `soilGradingQualityFactor` (`:457`), which `crop-completion.ts:1742` passes into harvest settlement; `yieldPotential` (`yield.ts:17`) is called at `crop-completion.ts:947`. The published marker table is `SOIL_CLASS_YIELD_MULT`, and `soilClassYieldTableProvenance()` (`soil-grading.ts`) is surfaced in `get_soil_report` (`observe.ts:1034`).

**No new finding:** the ceiling reaches settled yield through the grading factor, not just docs.

**Verdict:** ceiling is live at settlement.
