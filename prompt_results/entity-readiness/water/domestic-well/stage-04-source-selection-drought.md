# Stage 4 - Source selection under drought

**Stage question:** Does `selectWaterSource` filter on drought-adjusted annual limit and positive availability, sort deterministically, and expose the well cut to the agent?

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
| Selection filters availability > 0 and `annual_limit × availability ≥ required`, plus optional daily LPM | `src/farmbench/catalog/water.ts#selectWaterSource` (130-172) | source-verified | confirmed |
| Sort: cheapest delivered cost, then reliability desc, then id | `#selectWaterSource` (165-171) | source-verified | confirmed |
| Well cut = 1 − 0.25·severity; reclaimed 1 − 0.1·severity; surface cutoff 0.35 + (1 − reliability)·0.5 | `#waterSourceDroughtAvailability` (70-90) | source-verified | confirmed |
| Drought severity comes from the active event band | `src/farmbench/engine/water-rights.ts#droughtSeverityForState` (310-319) | source-verified | confirmed |
| The drought-adjusted capacity is reported by buy and status | `src/farmbench/tools/registry/water.ts` (392-422, 230-300) | source-verified | confirmed |

## Trace

Drought event → `droughtSeverityForState` → `selectWaterSource`/`waterSourceDroughtAvailability` → status and purchase readouts show the cut; settlement applies `wellCapacityMm` with the same severity.

## Gaps

- None source-verified.
