# Stage 4 — Soil state and quality

## Scope

Soil creation and texture limits, biological nutrient/pH limiters, lime, mass balance, and the soil-quality NAV adjustment for the C-class `crp_ready_strip_35` field.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Soil creation | Pass | `src/farmbench/engine/soil.ts#createSoil` takes a texture and creates water, temperature, pH and N/P/K pools. `SOIL_TEXTURES` is the closed six-texture set; `SOIL_NITROGEN_BASELINES` supplies texture-specific N pools. The acquisition path maps soil class `C` to `clay_loam` through the local `soilTextureForClass` helpers in `leases.ts` and `land-auctions.ts`. | source-verified |
| Capacity constants | Pass | `fieldCapacityMmForTexture` and `wiltingPointMmForTexture` give clay-loam 260 / 110 mm. Initial water is 182 mm; initial N is 57.5 kg/ha (32.5 nitrate + 25 ammonium), P 20, K 150, pH 5.9. | source-verified (arithmetic) |
| Water / nutrient movement | Pass | `updateSoilWithFlux` is the live writer in `agronomy-field-weather.ts#settleFieldWeatherAndSoil` and `agronomy.ts`. It calls `nitrateLeachingKgHa` and `nutrientMassBalance` (`soil.ts:1015-1138`); `nitrateLeachingKgHa` is consumed by the same flux path. | source-verified |
| Yield limiters | Pass | `phQualityFactor` scales `nutrientQuality` in `agronomy.ts`; `nutrientSufficiency` is called by `crop-nutrients.ts` and `spatial-nutrients-spray-health.ts` for uptake. Initial pH 5.9 gives a 0.97 pH factor under `PH_OPTIMAL_BAND = [6, 7]`. | source-verified (arithmetic) |
| Lime | Pass | `applyLime` is called by the lime work-order handler and `crop-operations.ts`; the response curve moves pH toward 6.8 and is bounded in `phQualityFactor`. | source-verified |
| NAV soil quality | Pass | `scoring.ts#environmentalQualityBreakdown` prices `acres × SOIL_QUALITY_CENTS_PER_ACRE × (factor − 1)` at `SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, with a 0.5–1.1 factor clamp and compaction, deep-compaction and stone write-downs. For the initial C/clay-loam profile, N/P/K ratios are 0.605/0.526/0.75, average 0.627193; the 35-acre adjustment is **−104,386¢** before compaction/deep/stone. The `program_eligible` feature does not add a separate CRP NAV bucket; no such bucket exists in `computeNav`. | source-verified (arithmetic) |
| Effective / durable | Pass | Soil changes are committed into the field record, survive the tick and are included in `computeNav` / `computeDetailedNav` through the quality breakdown. `assertSoils` validates every field's `SoilState`. | source-verified |
| Observation | Pass | `get_field_status` publishes texture, organic matter, N/P/K, pH, soil water, soil temperature, compaction and trafficability reason. | source-verified |

## Outcome

**Functional (source).** Soil creation, biological limiters, lime, flux accounting and the C-ground NAV adjustment are all live. No soil finding is opened; the stage-5 observation gap is tracked separately as CRP-12.

## Findings referenced

None in stage 4.
