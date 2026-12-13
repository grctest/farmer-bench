# Stage 4 - Source selection under drought

**Stage question:** Is source selection deterministic under a seeded drought, and is the surface cutoff consequential for a held right?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (cutoff not applied to delivery - WRA-03) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Availability: well 1 − 0.25·severity, reclaimed 1 − 0.1·severity, surface cutoff 0.35 + (1 − reliability)·0.5 | `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` (70-90) | source-verified | confirmed |
| Selection filters and sorts deterministically | `#selectWaterSource` (130-172) | source-verified | confirmed |
| Status publishes availability and drought capacity per source | `src/farmbench/tools/registry/water.ts` (152-200) | source-verified | confirmed |
| Purchase refuses a source with zero deliverable capacity | `#buy_water_right` (392-422) | source-verified | confirmed |
| Feasibility and settlement use `wellCapacityMm` (25% cut) for every right, ignoring the surface cutoff | `water-rights.ts#wellCapacityMm` (286-301); `#checkIrrigationFeasibility` (735-760); `#applyIrrigateCompletion` (1747-1758) | source-verified | **WRA-03** |
| Severity comes from the active event band | `#droughtSeverityForState` (310-319) | source-verified | confirmed |

## Trace

Drought event → severity → selection/status apply the source-specific cut → held right checked and settled with the well cut only.

## Gaps

- **WRA-03:** a held surface right keeps delivering when the catalog says the river is unavailable.
