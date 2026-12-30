# Stage 4 — Soil state and quality

## Scope

Verify `createSoil`, `SOIL_NITROGEN_BASELINES`, `SOIL_TEXTURES`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `phQualityFactor`, `nutrientSufficiency`, `applyLime`, `nutrientMassBalance` reach biological yield, and that `SOIL_QUALITY_CENTS_PER_ACRE = 8_000` with 0.5–1.1 clamp and compaction/deep/stone write-downs is a live NAV adjustment for A ground.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Soil seed | `createSoil(texture)` seeds N/P/K baselines and texture-derived capacities | `engine/soil.ts#createSoil` (line 191) | source-verified |
| Baselines/textures | `SOIL_TEXTURES` (line 27), `SOIL_NITROGEN_BASELINES` (line 103) | `engine/soil.ts` | source-verified |
| Texture capacities | `fieldCapacityMmForTexture` (265), `wiltingPointMmForTexture` (270) | `engine/soil.ts` | source-verified |
| Soil class → texture | `buy_land`/`fieldForParcel` map `A` → `silt_loam`, `C` → `clay_loam`, else `loam` | `leases.ts#soilTextureForClass`; `land-auctions.ts#soilTextureForClass` | source-verified |
| pH gate | `phQualityFactor` is read into the crop quality daily product and nav | `agronomy.ts` line 2052 (and 2343 zone path); `soil.ts#phQualityFactor` (754) | source-verified |
| Nutrient gate | `nutrientSufficiency` used by `crop-nutrients.ts` and `nutrient-demand.ts` | `engine/crop-nutrients.ts:261`, `engine/nutrient-demand.ts:750`; `soil.ts#nutrientSufficiency` (818) | source-verified |
| Lime | `applyLime` in `crop-operations.ts` completion, zone lime (`crop-zone-commit.ts`), and `registry-work-order-lime.ts` | `soil.ts#applyLime` (733) | source-verified |
| Mass balance | `nutrientMassBalance` called inside soil flux update | `soil.ts` line 1138 | source-verified |
| NAV soil quality | `navCore` computes `soilQualityFactor` from N/P/K ratios × compaction × deepCompaction × stone, clamped 0.5..1.1, multiplied by `acres * SOIL_QUALITY_CENTS_PER_ACRE` (8,000) and added to `environmentalQuality` | `engine/scoring.ts` lines 433, 608–654 | source-verified |

## Trace

- **Public surface**: no direct soil write tool; soil is mutated by agronomy flux (`updateSoilWithFlux`), lime/fertilize work orders (`applyFieldOperationCompletion`), and read by `get_field_status`.
- **Handler → mutation**: `plant_field` → `createCropStand`/rotation quality; `fertilize`/`lime` completions settle chemistry; per-tick agronomy advances soil.
- **Engine mutation**: `updateSoilWithFlux` updates water, N, P, K and temperature.
- **Scheduler/Night**: agronomy per-tick pass (`createAgronomySystem`), decomposition/mineralization helpers.
- **Persisted state/invariants**: `field.soil`; history invariants; soil quality is recomputed each NAV read from persisted pools.
- **Observation**: `get_field_status` publishes soil texture, organic matter, N/P/K, pH, waterMm, temperature.
- **Ledger/NAV**: soil quality is a signed NAV bucket in `environmentalQuality` (not a cash posting); opening neutral.
- **Units**: kg/ha pools, mm water, pH unitless; whole cents for NAV.

## Status

**Functional in source.** Soil state reaches yield (`phQualityFactor`, `nutrientSufficiency`, `waterStress`) and NAV (`soilQualityCents`, 8,000/ac clamp 0.5–1.1). Runtime not re-probed.
