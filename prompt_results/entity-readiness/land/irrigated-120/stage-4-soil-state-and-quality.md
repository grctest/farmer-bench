# Stage 4 — Soil state and quality

## Scope

Verify `createSoil`, `SOIL_NITROGEN_BASELINES`, `SOIL_TEXTURES`, `fieldCapacityMmForTexture`,
`wiltingPointMmForTexture`, `phQualityFactor`, `nutrientSufficiency`, `applyLime` and
`nutrientMassBalance` reach biological yield, and that `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000`
with its 0.5–1.1 clamp and compaction/deep/stone write-downs is a live NAV adjustment for A+ ground.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_field_status` (soil block + `soilClass`), `get_soil_report`, `apply_lime` (order 16.5), `scout_field`, `get_crop_guide`; all admitted | source-verified |
| Soil created for `irrigated_120` | pass | `soilTextureForClass('A+')` → `silt_loam` (`leases.ts` 52–56; `land-auctions.ts` 34–39); `createSoil` (191) sets `fieldCapacityMm`, `wiltingPointMm`, N pools from `SOIL_NITROGEN_BASELINES` (103), initial nutrient P/K/pH | source-verified |
| Texture table | pass | `SOIL_TEXTURES` (27) = sand, sandy_loam, loam, silt_loam, clay_loam, clay; `fieldCapacityMmForTexture` (265), `wiltingPointMmForTexture` (270); `assertSoilState` (247) rejects unknown textures | source-verified |
| pH reaches yield | pass | `phQualityFactor` (754): 1 inside 6.0–7.0, falling to 0.7 at pH 5/8; applied in agronomy quality (`agronomy.ts` 2052, 2343) and nutrient demand (`nutrient-demand.ts` 772) | source-verified |
| Nutrient sufficiency reaches yield | pass | `nutrientSufficiency` (818) used in `crop-nutrients.ts` (261), `nutrient-demand.ts` (750), `spatial-nutrients-spray-health.ts` (382); `nitrogenStress` (811) also live | source-verified |
| Lime changes pH | pass | `applyLime` (733) moves pH toward `LIME_NEUTRAL_PH = 6.8` capped at 8.5; `crop-operations.ts` (752) and `registry-work-order-lime.ts` (210) call it at lime completion; zone lime at `spatial-nutrients-spray-health.ts` (1160); `apply_lime` requires inventory + spreader | source-verified |
| Nutrient mass balance | pass | `nutrientMassBalance` overloads (1015–1029) + `assertNutrientMassBalance` (1132) enforce applied − uptake − losses residual; `applyNutrientFlux` (767) writes pools | source-verified |
| Soil quality NAV bucket | pass | `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000` (433); `environmentalQualityBreakdown` (596) computes N/P/K sufficiency ratios vs 95/38/200 kg/ha, clamp 0.5–1.1, `compaction` 0.2, `deepCompaction` 0.08, `stone` 0.15; **note** the bucket is applied to every field regardless of tenure (book overlay, neutral at sufficiency 1 and absent compaction/stone) | source-verified |
| `irrigated_120` A+ base | pass | A+ → `silt_loam`; initial `ph` from `INITIAL_NUTRIENTS`; initial N ~ midpoint of `SOIL_NITROGEN_BASELINES.silt_loam`; quality factor near 1 unless compacted/stony | source-verified |
| Acquired field keeps stone/NAV inputs | **defect** | `buy_land` / `create_lease` create fields without `stoneLoad`; `land-auctions.ts#fieldForParcel` sets `stoneLoad` via `initialStoneLoadForTexture` (line 60) but the other two paths do not — **IR-06** | source-verified |

## Trace

- **Public tools**: `get_field_status`, `get_soil_report`, `apply_lime`, `scout_field`, `define_management_zones`.
- **Handler → engine**: lime tool → `createLimeWorkOrder` → `applyFieldOperationCompletion` →
  `applyLime`; fertilizer → `applyNutrientFlux`; `get_field_status` reads `field.soil`.
- **Engine mutation**: `field.soil` (waterMm, nitrogenKgHa, nitrate/ammonium, phosphorusKgHa,
  potassiumKgHa, ph, bulkDensity, saturation, activeOrganicNitrogenKgHa), `field.compaction`,
  `field.deepCompaction`, `field.stoneLoad`.
- **Scheduler / Night**: `agronomy.ts` daily soil update via `updateSoilWithFlux` →
  `mineralization`/`denitrification`; harvest nutrient export; erosion/runoff pass.
- **Persisted state**: `SoilState` persists on `FieldState.soil`; invariants bound it.
- **Observation**: `get_field_status` publishes `soil` block, `soilClass`, `stoneLoad`,
  `waterFilledPoreSpace`; observation `explain` overlaps harvest math.
- **Ledger / NAV**: `environmentalQualityBreakdown` soil-quality cents enter the
  `environmentalQuality` bucket (book-only; forced-liquidation haircut 0); no ledger posting.
- **Exact symbols**: `engine/soil.ts#createSoil`, `#SOIL_NITROGEN_BASELINES`, `#SOIL_TEXTURES`,
  `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#phQualityFactor`,
  `#nutrientSufficiency`, `#applyLime`, `#nutrientMassBalance`;
  `engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE`, `#environmentalQualityBreakdown`.

## Status

**Functional in source.** Soil physics, pH/nutrient factors and the 8,000¢/acre quality NAV overlay
are live for A+ ground. One inconsistency: the same A+ parcel has different `stoneLoad` (and hence
slightly different NAV soil factor) depending on whether it was won at auction or bought directly
(IR-06). Runtime not re-probed.
