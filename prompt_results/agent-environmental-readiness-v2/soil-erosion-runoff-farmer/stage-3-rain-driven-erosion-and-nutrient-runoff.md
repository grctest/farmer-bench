# Stage 3 — Rain-driven erosion and nutrient runoff

**Verdict: FUNCTIONAL for settlement; observation estimate diverges from settled truth.**

- Erosion: `src/farmbench/engine/agronomy.ts:1006-1013` calls `soil.ts#erosionLossKgHaPerYear` (`:1117-1131`) with `annualRainMm: 900 + localWeather.precipMm * 10`, slope from soil class, `coverPct` and residue, then applies the tillage multiplier. Loss is persisted as `erosionLossKgHa` (`:1072`) and a nightly fraction debits pools via the private `applyNightlyErosionLoss` (`:728-747`, called at `:1033-1036`). `soilLostKgHa` accumulates on the stand (`:1480-1485`).
- P/K runoff: `src/farmbench/engine/agronomy-field-weather.ts:297-317` calls `soil.ts#phosphorusPotassiumRunoffKgHa` (`:1250-1286`) with settled `runoffDepthMm`, slope and cover, then debits P/K through `applyNutrientFlux`. Only "managed" fields (crop/residue/erosion record) are charged.
- Waterway sediment: `agronomy.ts:1014-1024` calls `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` (`:601-619`) for tiled fields and folds it into `erosionLossKgHa` (`:1025-1027`). The conveyance-aware seam `waterwaySedimentLossForField` (`:626-641`) is **not** called in production.
- **Finding:** observation uses `slopePct: 0` (`observe-views.ts:1803`) and `coverPct` derived only from residue presence (`:1804`), so the agent's `runoffPKgHa/runoffKKgHa` read cannot match the settled runoff on a sloping field.
- **Finding:** `soil.ts#applyErosionSoilDebit` (`:1302-1350`), which carries enriched P/K/N/OM out of the field, has **no production caller**; the live debit is the simpler private helper in `agronomy.ts`.

Design intent: `lat.md/crops.md#Soil` ("erosionLossKgHaPerYear and phosphorusPotassiumRunoffKgHa price losses").
