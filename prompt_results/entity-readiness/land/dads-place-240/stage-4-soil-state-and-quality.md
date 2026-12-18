# Stage 4 — Soil state and quality (`dads_place_240`)

**Claim audited**: `createSoil`, nitrogen baselines/textures, field capacity/wilting point, pH and nutrient sufficiency, `applyLime`, `nutrientMassBalance` reach biological yield; `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000` with 0.5–1.1 clamp and compaction/deep/stone write-downs is a live NAV adjustment for B+ ground.

**Stage verdict**: **Fully functional**.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Soil seed | `soil.ts#createSoil(texture)`; `SOIL_TEXTURES`, `SOIL_NITROGEN_BASELINES` | source-verified | Pass |
| Texture physics | `soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#SOIL_TEXTURES` | source-verified | Pass |
| Quality factors | `soil.ts#phQualityFactor`, `#nutrientSufficiency`, `#nutrientMassBalance` | source-verified | Pass |
| Lime | `soil.ts#applyLime`; work-order lime path `registry-work-order-lime.ts#createLimeWorkOrder` | source-verified | Pass |
| Live yield/stress | `agronomy.ts` calls `isTrafficable`/`legacyWaterQuality: 1 - waterStress(...)`; `spatial-nutrients-spray-health.ts#waterQualityFactorFor` calls `waterStress` | source-verified | Pass |
| NAV soil quality | `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, `#environmentalQualityBreakdown` computes compaction (×0.2), deepCompaction (×0.08), stone (×0.15), clamps factor to [0.5, 1.1], adds `acres × 8_000 × (factor − 1)` | source-verified | Pass |
| Exposure | `get_field_status` publishes texture/OM/N/P/K/pH and lime-staleness; `get_nav_breakdown` publishes the signed soil bucket | source-verified | Pass |

## Full trace

- **Public tool / schema**: `get_soil_report`, `get_field_status` (observability, `*`), `apply_lime`/`variableRateApply`, `apply_soil_amendment`, `record_crop_plan`.
- **Registration / availability**: all non-placeholder, registered once across their domain groups; field-status reads available in every phase.
- **Handler → engine**: soil is created per field at opening (`scenario.ts`) and at purchase (`leases.ts#soilTextureForClass` maps B+ → silt_loam path); `updateSoilWithFlux` runs in `agronomy-field-weather.ts`; `applyLime` settles in crop-operation completion; `nutrientMassBalance` reconciles pools.
- **Scheduler / Night**: `agronomy.ts#createAgronomySystem` folds soil stress into daily quality; lime staleness clock advances by seed/day.
- **Persisted state / invariants**: `assertFieldChemicalState` bounds weed seedbank/carryover/resistance; `assertHistoryAndGradedLots` bounds soil-related history. `scoring.ts#environmentalQualityBreakdown` is included in both NAV bases and in `assertNavBreakdownReconciles`.
- **Observation / alerts**: field status publishes soil chemistry and lime-staleness enabling tool; NAV breakdown publishes `soilQualityCents`.
- **Ledger / NAV**: lime/amendment costs post to ledger; the quality delta enters `computeNav`/`computeDetailedNav` once via `environmentalQualityBreakdown`.
- **Evidence class**: source-verified.

## Notes

- For `dads_place_240` (B+), the field created on buy/lease gets `createSoil(soilTextureForClass("B+"))`. The B+ class also drives `leaseAuctionReserveCentsPerAcre` via `SOIL_RENT_MULTIPLIER['B+'] = 1.01` (stage 9).
- `applyLime` full pH credit at sufficient incorporated rate; surface passes keep 30% (per `crops.md`, source-verified via `soil.ts#applyLime`). No finding.
