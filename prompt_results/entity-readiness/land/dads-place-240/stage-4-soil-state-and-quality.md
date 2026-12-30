# Stage 4 — Soil state and quality

**Verdict: Partially functional (source-derived; runtime not re-probed).**
`dads_place_240` receives `createSoil('loam')` (B+ → loam); the soil baseline, field capacity/wilting point, pH quality, nutrient sufficiency, lime application and mass balance all feed agronomy, and `SOIL_QUALITY_CENTS_PER_ACRE = 8,000` with the 0.5–1.1 clamp and compaction/deep/stone write-downs is a live NAV adjustment. The B+ class collapses onto the B texture (DP-10) and the fresh loam soil immediately writes NAV down by 848,640¢.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `SOIL_TEXTURES`, `SOIL_NITROGEN_BASELINES`, `createSoil` | `engine/soil.ts:27,103,191` | source-verified |
| `fieldCapacityMmForTexture` / `wiltingPointMmForTexture` used by `createSoil` | `soil.ts:265,270` | source-verified |
| `phQualityFactor`, `nutrientSufficiency`, `applyLime`, `nutrientMassBalance` | `soil.ts:754,818,733,1015` | source-verified |
| `SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, clamp 0.5–1.1, compaction ×0.8, deep ×0.08, stone ×0.15 | `scoring.ts:433,606-655` | source-verified |
| `environmentalQualityBreakdown` is a signed NAV bucket in both bases | `scoring.ts:1141` (`computeNav`) | source-verified |
| B+ maps to `loam` via `soilTextureForClass` (A+/A → silt_loam, B+/B → loam, C → clay_loam) | `leases.ts:130`; `land-auctions.ts:32` | source-verified (DP-10) |
| Fresh loam N/P/K 52.5/18/130 vs reference 95/38/200 → factor 0.5581 → −848,640¢ for 240 ac | source arithmetic from `soil.ts:103,180` + `scoring.ts:606-655` | source-verified |
| Field creation paths use `createSoil` (buy_land, create_lease, auction win) | `leases.ts:1160`; `land-auctions.ts:59` | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `get_field_status` (`*`, exposes texture, organic matter, N/P/K, pH, compaction, stoneLoad, limeStatus), `get_crop_guide`, `plant_field`, `apply_lime` via work orders |
| Handler | `observability.ts#get_field_status`; `registry-work-order-lime.ts` (lime work order) |
| Engine mutation | `createSoil` at field creation; `updateSoilWithFlux` in agronomy; `applyLime` at lime completion |
| Night/scheduler caller | agronomy tick (`agronomy-field-weather.ts:313`) applies the flux; `scheduler` completes lime |
| Persisted state | `field.soil` (`texture`, `organicMatterPct`, `waterMm`, `fieldCapacityMm`, `wiltingPointMm`, `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, `temperatureC`, `bulkDensityGcm3`, `saturation`, `activeOrganicNitrogenKgHa`) |
| Observation | `get_field_status.soil` + `limeStatus`, `compaction`, `stoneLoad` |
| NAV | `soilQualityCents` signed bucket inside `environmentalQuality` |
| Invariants | soil texture/bounds checks in `state/invariants.ts` |

## Findings

- **DP-10 (Low)** — B+ and B both map to `loam`, so the B+ premium is only the 1.01 rent multiplier and catalog price; the fresh loam soil-quality NAV write-down (−848,640¢) is present and should be intentional/documented.

