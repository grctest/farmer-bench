# Stage 5 — Field condition and trafficability

## Scope

Dry, trafficable, well-drained is best; waterlogged above
`TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`, crusted, compacted or stony is worst. Verify
`isTrafficable` / `soilTrafficabilityReason`, `waterStress` (live `soil.ts` path),
`updateSoilWithFlux`, `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa` and the
frost-pocket/hail microclimate are read before work is committed and published in `get_field_status`.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed / read | pass | `get_field_status` publishes `trafficable`, `soilWaterMm`, `trafficabilityReason`, `waterFilledPoreSpace`, `stoneLoad`, `erosionLossKgHa`, `runoffPKgHa`, `hailDamagePct`, `hailReplantRecommended`, `frostPocketOffsetC`; `get_field_microclimate` (observability 2531) | source-verified |
| Trafficability gate | pass | `soil.ts#soilTrafficabilityReason` (466): frozen if `temperatureC < 2`; saturated if `plantAvailableWaterFraction >= 0.85` **or** `fieldWaterFilledPoreSpace >= 0.75` (`TRAFFICABILITY_MAX_WFPS`); else `trafficable`. `isTrafficable` (684) wraps it | source-verified |
| Gate is enforced before work | pass | `registry-work-order-planting.ts` (921, 1901) blocks plant on untrafficable soil; `registry-work-orders.ts` (1100) permits `trafficOverride`; `machinery/hire-contractor.ts` (350) blocks till; `scheduler`/`machinery-system.ts` (207, 308) carry the reason | source-verified |
| Live `waterStress` | pass | `soil.ts#waterStress` (673) = `1 − (waterMm − wiltingPoint)/(FC − WP)` clamped 0..1; live callers `automation.ts` (620), `agronomy.ts` (1982), `spatial-nutrients-spray-health.ts` (485), `observability.ts` (956) | source-verified |
| Soil water update | pass | `updateSoilWithFlux` (521) called by `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (313) nightly; includes infiltration, runoff, drainage, ponding, tile drainage, ET and nutrient flux | source-verified |
| Erosion | pass | `erosionLossKgHaPerYear` (1246) called by `agronomy.ts` (1541); stored on `field.erosionLossKgHa`; `get_field_status` reports it (or `null` when not published) | source-verified |
| P/K runoff | pass | `phosphorusPotassiumRunoffKgHa` (1435) called from `observe-views.ts` (5622) for the field status read; `runoffForField` (1394) used by `automation.ts` for the optional routed-runoff path | source-verified |
| Compaction / stone | pass | `field.compaction`, `field.deepCompaction`, `field.stoneLoad` are read in `environmentalQualityBreakdown` (scoring) and `stoneQualityFactor` for stone-sensitive crops; compaction written by wet traffic (`compactionUplift`) | source-verified |
| Microclimate / frost pocket / hail | pass | `fieldWeatherProfileForField` + `frostPocketOffsetForProfile` feed `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (local tMin/tMax vs regional); `fieldDecisionProjection` publishes `frostPocketOffsetC`; hail damage stored on the stand and surfaced by `get_field_status` (`hailDamagePct`, `hailReplantRecommended`) | source-verified |
| Microclimate state on acquired fields | **defect** | `buy_land`/`create_lease`/`fieldForParcel` do not attach `microclimate` or setbacks (scenario builder does), so the acquired field falls back to the default profile and has no recorded setback distances (IR-01/IR-06) | source-verified |

## Trace

- **Public tools**: `get_field_status`, `get_field_microclimate`, `plant_field`, `till_field`,
  `spray_field`, `harvest_field`, `hire_contractor` (all check trafficability).
- **Handler → engine**: order creation reads `soilTrafficabilityReason`; `agronomy-field-weather.ts`
  advances `field.soil` and writes `field.erosionLossKgHa`; `observe-views.ts` projects runoff.
- **Engine mutation**: `field.soil` (`waterMm`, `temperatureC`, `ph`, etc.), `field.compaction`,
  `field.deepCompaction`, `field.erosionLossKgHa`, `field.microclimate` (set at opening / via tool).
- **Scheduler / Night**: every Night tick advances field weather and soil; weather-paused orders
  resume only when trafficability and window allow.
- **Persisted state**: `SoilState` + field scalars; `field.microclimate`; `cropStand.hailDamagePct`.
- **Observation**: `get_field_status` returns the field condition read; `fieldDecisionProjection`
  computes `erosionReported`, `runoffPKgHa`, `trafficabilityReason`, `waterFilledPoreSpace`.
- **Ledger / NAV**: no direct posting; condition feeds yield and the soil-quality NAV overlay.
- **Exact symbols**: `engine/soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (404),
  `#TRAFFICABILITY_MAX_WFPS` (412), `#soilTrafficabilityReason` (466), `#isTrafficable` (684),
  `#waterStress` (673), `#updateSoilWithFlux` (521), `#erosionLossKgHaPerYear` (1246),
  `#phosphorusPotassiumRunoffKgHa` (1435).

## Status

**Functional in source.** Trafficability, live water stress, soil-water update, erosion, P/K runoff
and the frost/hail microclimate are wired and observable. The only gap is the same acquisition
identity loss (microclimate/setbacks not copied on acquired fields). Runtime not re-probed.
