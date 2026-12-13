# Stage 5 - Field condition and trafficability

**Stage question:** Are trafficability, water stress, erosion/runoff and microclimate read before work and published?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Trafficability + reason | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason` | source-verified | confirmed |
| 0.85 water fraction | `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` | source-verified | confirmed |
| Live water stress | `#waterStress` | source-verified | confirmed |
| Flux update | `#updateSoilWithFlux` | source-verified | confirmed |
| Erosion / runoff | `#erosionLossKgHaPerYear`, `#phosphorusPotassiumRunoffKgHa` | source-verified | confirmed |
| Setbacks | `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `#withFieldSetbacks`, `#MAX_FIELD_SETBACK_M` | source-verified | confirmed |
| Major flood trafficability days | `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays` | source-verified | confirmed |
| Microclimate | `src/farmbench/engine/scenario.ts#microclimateForIdentity` | source-verified | confirmed |
| Status publishes condition | `src/farmbench/tools/registry/observability.ts` | source-verified | confirmed |

## Trace

Weather + soil water → trafficability → erosion/runoff → status; pivot water interacts through rights (stage 8).
