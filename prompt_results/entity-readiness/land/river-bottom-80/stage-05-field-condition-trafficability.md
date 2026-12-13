# Stage 5 - Field condition and trafficability

**Stage question:** Are trafficability, water stress, erosion/runoff and the flood-risk microclimate read before work and published?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Trafficability gate | `src/farmbench/engine/soil.ts#isTrafficable` | source-verified | confirmed |
| Reason surface | `#soilTrafficabilityReason` | source-verified | confirmed |
| 0.85 max available-water fraction | `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` | source-verified | confirmed |
| Live water stress | `#waterStress` | source-verified | confirmed |
| Flux update | `#updateSoilWithFlux` | source-verified | confirmed |
| Erosion / runoff | `#erosionLossKgHaPerYear`, `#phosphorusPotassiumRunoffKgHa` | source-verified | confirmed |
| Flood-risk setback for opening fields | `src/farmbench/engine/scenario.ts#parcelSetbackDistances` (8 m to water) | source-verified | confirmed |
| Flood-risk setback for acquired fields | field has no `parcelFeatures` (RB-01) → `distanceToWaterM` is the generic 60 m | source-verified | **RB-01 (Medium)** |
| Flood-risk advisory in status | `src/farmbench/tools/registry/observability.ts` (~607-612) | source-verified | confirmed |
| Microclimate seeded | `scenario.ts#microclimateForIdentity`; acquired fields get none | source-verified | partial |

## Trace

Weather-driven flood/water state → soil water → trafficability → field work. The `flood_risk` feature changes distances and messaging; actual flooding is from weather. Acquired fields lose the feature-driven distances.

## Gaps

- RB-01: feature not carried to acquired fields.
- RB-03: the feature itself has no hydrology/yield multiplier.
