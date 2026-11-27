# Stage 3 — Rain-driven erosion and nutrient runoff

**Design intent.** `lat.md/crops.md#Soil` and `lat.md/land-water.md#Drainage` say rain and cover drive soil loss and P/K runoff; the prompt requires real state mutation, not a notice.

**Exposed / reachable / functional**

- **P/K runoff is live**: `settleFieldWeatherAndSoil` calls `phosphorusPotassiumRunoffKgHa` with realized `runoffDepthMm`, soil P/K, soil-class `slopePct` and `coverPct` (`src/farmbench/engine/agronomy-field-weather.ts:200-225`), then subtracts the loss via `applyNutrientFlux` (`:226-233`). Thresholds are in `soil.ts#phosphorusPotassiumRunoffKgHa` (:1176).
- **Soil erosion is live**: `createAgronomySystem` calls `erosionLossKgHaPerYear` with `annualRainMm = 900 + localWeather.precipMm*10`, cover, residue and tillage multiplier (`src/farmbench/engine/agronomy.ts:762-769`), adds waterway sediment (`:770-780`), stores `field.erosionLossKgHa` (`:781-783`) and removes topsoil at night through `applyNightlyErosionLoss` (`:784-792`).
- **Waterway sediment is live** on tiled fields: `waterwaySedimentLossKgHa` (`src/farmbench/engine/tile-drainage.ts:488-506`) is called from `agronomy.ts:770-779` using `runoffDepthMm` and drainage waterway condition; `install_tile` is a registered tool (`tools/registry/field-work.ts:832`).
- Telemetry `soilLostKgHa` is written to the stand (`agronomy.ts:1183-1188`) and surfaced in observation.

**Broken / missing for an AI agent**

- Settlement calls `waterwaySedimentLossKgHa` **directly**, bypassing the documented live-path seam `waterwaySedimentLossForField` (`tile-drainage.ts:513-528`), so the `waterwayConveyanceShare` credit never applies in the season.
- `phosphorusPotassiumRunoffKgHa` thresholds are calibrated against the earlier audit concern (CHANGELOG Unreleased: "P/K burn thresholds are calibrated to reachable pools"), but the read tool uses `slopePct: 0`, so an agent watching `get_erosion_status` sees a smaller loss than actually settled.

**Fix.** Call `waterwaySedimentLossForField` from `agronomy.ts:772` and pass real slope to all read-side runoff/sediment helpers.
