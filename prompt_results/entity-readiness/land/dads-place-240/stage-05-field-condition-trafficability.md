# Stage 5 - Field condition and trafficability

**Stage question:** Are the trafficability gate, the live water-stress path, soil-water flux, runoff/erosion and the frost/hail microclimate read before work is committed and published in `get_field_status`?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Trafficability is one predicate over available water (0.85 cap), frost and compaction | `src/farmbench/engine/soil.ts#isTrafficable` (677-679), `#soilTrafficabilityReason` (464-...), `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (402) | source-verified | confirmed |
| Work-order validation refuses non-trafficable ground unless an override is supplied | `src/farmbench/tools/registry-work-orders.ts` (656) | source-verified | confirmed |
| Water stress is the live `soil.ts` path, read by agronomy, Night automation and the soil report | `#waterStress` (667-675); callers `src/farmbench/engine/agronomy.ts` (1903), `src/farmbench/engine/automation.ts` (550), `src/farmbench/tools/registry/observability.ts` (914) | source-verified | confirmed |
| Soil water is advanced by the quarter-day flux, including tile drainage | `#updateSoilWithFlux` (518-...); caller `src/farmbench/engine/agronomy-field-weather.ts` (321-328) | source-verified | confirmed |
| Erosion loss is computed in the agronomy tick | `#erosionLossKgHaPerYear` (1232); caller `src/farmbench/engine/agronomy.ts` (1481) | source-verified | confirmed |
| P/K runoff reads persisted soil and residue | `#phosphorusPotassiumRunoffKgHa` (1420); caller `src/farmbench/engine/observe-views.ts` (2997); `#runoffForField` (1379); caller `agronomy-field-weather.ts` (358-367) | source-verified | confirmed |
| Frost-pocket offset and hail damage come from the field microclimate | `src/farmbench/engine/agronomy-field-weather.ts` (146); `src/farmbench/engine/weather.ts#frostPocketOffsetForProfile` (772), `#hailDamageForField` (1602) | source-verified | confirmed |
| `get_field_status` publishes trafficability, reason, WFPS, erosion and damage readouts | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (590-591, 639-641, 677-714) | source-verified | confirmed |

## Trace

Weather/agronomy → `resolveFieldWeather` (microclimate, frost offset) → `tileDrainageForSoilWater` → `updateSoilWithFlux` → `runoffForField` → `applyNutrientFlux` → `pondDepthMmForField`; work order creation consults `isTrafficable`; `get_field_status` projects the persisted field (trafficable flag, reason, water-filled pore space, erosion, crust, hail/frost damage).

## Gaps

- None source-verified for dads; the B+ field uses the same loam texture as B, which is covered by DP-02 in stage 4.
