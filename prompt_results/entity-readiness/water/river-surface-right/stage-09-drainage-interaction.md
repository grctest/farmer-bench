# Stage 9 - Drainage interaction

**Stage question:** Do tile drainage curves and outlet control change the same field water state the right irrigates, so over-irrigation and blocked drainage compound instead of cancelling silently?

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
| Tile drainage removes surplus from the same soil water pool | `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` (229-245); `src/farmbench/engine/agronomy-field-weather.ts` (312-328) | source-verified | confirmed |
| Effective coefficient derates blowout ×0.15 and blocked outlet ×0.25 | `#effectiveDrainageCoefficientMmPerDay` (185-203) | source-verified | confirmed |
| Outlet block/unblock is a live action | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (`manage_water_ops`, 341-342); `tile-drainage.ts#setOutletBlocked` (171-177) | source-verified | confirmed |
| Waterlogging and trafficability factors | `#drainedWaterloggingFactor` (293), `#drainageTrafficabilityGain` (368) | source-verified | confirmed |
| Both irrigation and drainage settle through `updateSoilWithFlux` on `field.soil` | `soil.ts#updateSoilWithFlux` (518); `water-rights.ts#applyIrrigateCompletion` | source-verified | confirmed |

## Trace

Irrigation adds mm to `field.soil.waterMm`; the quarter-day agronomy flux applies ET and tile drainage to the same pool; a blocked outlet or blowout throttles drainage, so wet soil persists into trafficability and waterlogging.

## Gaps

- None source-verified. Note that zoned irrigation writes `zoneSoils` (see the field-zones audit) while the field water balance writes `field.soil`; for the single-source river surface right on a non-flower field the field path is authoritative.
