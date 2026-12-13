# Stage 5 - Field condition and trafficability

**Stage question:** Are trafficability, water stress, erosion/runoff and microclimate read before work and published in field status?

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
| Trafficability gates work | `src/farmbench/engine/soil.ts#isTrafficable`; `agronomy.ts` field pass | source-verified | confirmed |
| Reason surface | `#soilTrafficabilityReason` | source-verified | confirmed |
| Max available-water fraction | `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` | source-verified | confirmed |
| Water stress is the live soil path | `#waterStress` | source-verified | confirmed |
| Flux update | `#updateSoilWithFlux` | source-verified | confirmed |
| Erosion and P/K runoff | `#erosionLossKgHaPerYear`, `#phosphorusPotassiumRunoffKgHa` | source-verified | confirmed |
| Home-yard setbacks 45 m well / 25 m house | `src/farmbench/engine/scenario.ts#parcelSetbackDistances`; `src/farmbench/engine/water-rights.ts` (~1449-1451) | source-verified | confirmed |
| Microclimate seeded per field | `src/farmbench/engine/scenario.ts#microclimateForIdentity` | source-verified | confirmed |
| Status publishes condition before commitment | `src/farmbench/tools/registry/observability.ts` field status | source-verified | confirmed |

## Trace

Soil water state → trafficability verdict and reason → field-work gate → status. The home place carries the farmstead well (home_yard) so `parcelSupportsIrrigation` is true for its field, and the well/house setbacks are the shortest published distances.
