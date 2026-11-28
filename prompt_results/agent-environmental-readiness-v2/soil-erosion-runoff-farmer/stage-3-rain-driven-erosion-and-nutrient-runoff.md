# Stage 3 — Rain-driven erosion and nutrient runoff

Rainfall must actually remove soil and P/K with real state mutation.

**Design intent:** `lat.md/crops.md#Soil` lists `erosionLossKgHaPerYear` and `phosphorusPotassiumRunoffKgHa` as priced losses; `lat.md/weather.md#Per-field weather and soil settlement` describes quarter-day settlement.

**What works (source-verified):** `erosionLossKgHaPerYear` (`soil.ts:1117`) is called with slope, annual rain, cover, residue and tillage multiplier (`agronomy.ts:1006-1012`); P/K runoff is computed for managed fields (`agronomy-field-weather.ts:301-309`) and debited through `applyNutrientFlux` (`:310-317`); nightly soil loss is capped at 0.2% (`agronomy.ts:1028-1035`).

**What is broken (source-verified, Medium):** waterway sediment settlement calls `waterwaySedimentLossKgHa` directly (`agronomy.ts:1014-1024`) and bypasses `waterwaySedimentLossForField` (`tile-drainage.ts:626`), which is the seam that applies `waterwayConveyanceShare`. The conveyance-aware helper is now used only in the observation tool (`observability.ts:2252`), so a maintained grassed waterway does not reduce settled sediment loss even though the read reports conveyance. This is F-3.

**Also still dead (source-verified, Medium-High):** `applyErosionSoilDebit` (`soil.ts:1302`) has no production caller; the live path is private `applyNightlyErosionLoss` (`agronomy.ts:728,1035`). The richer pool-aware debit advertised by docs is not the settlement path (F-2).

**Verdict:** erosion and P/K runoff settle for real; sediment conveyance and the enriched debit are not wired.
