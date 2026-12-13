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
| Erosion / P-K runoff | `#erosionLossKgHaPerYear`, `#phosphorusPotassiumRunoffKgHa` | source-verified | confirmed |
| Slope authority | `#slopePctForField` | source-verified | confirmed |
| Cover fraction authority | `#coverFractionForField` | source-verified | confirmed |
| Runoff authority | `#runoffForField` | source-verified | confirmed |
| Microclimate identity | `src/farmbench/engine/scenario.ts#microclimateForIdentity` | source-verified | confirmed |
| Status publishes condition | `src/farmbench/tools/registry/observability.ts` | source-verified | confirmed |

## Trace

Weather and soil water → trafficability → erosion/runoff using slope and cover → status. C ground is not given a special slope; slope is per-field identity/soil, so the C-class exposure is texture and multiplier driven (HQ-02).
