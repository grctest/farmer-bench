# Stage 4 - Source selection under drought

**Stage question:** Does `selectWaterSource` deterministically prefer the river when capacity is needed but drop it under drought, and is the surface cutoff applied to what a held right can actually deliver?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (cutoff not applied to delivery - RS-01) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Surface availability: cutoff 0.475; 0 at or above it, else 1 − severity/cutoff | `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` (70-90) | source-verified | confirmed |
| Selection filters by availability > 0, drought-adjusted annual limit and optional daily LPM, then sorts by cost, reliability, id | `#selectWaterSource` (130-172) | source-verified | confirmed |
| River energy cost (0.9×11 = 9.9¢/ML) is cheaper than the well (1.8×12 = 21.6¢/ML), so the river wins when both deliver | `#waterSourceCostCents` (93-104); catalog rows | source-verified arithmetic | confirmed |
| `get_water_status` publishes each source's availability, reliable flow, drought capacity, settled cost and recommendation | `src/farmbench/tools/registry/water.ts` (152-200) | source-verified | confirmed |
| A held right's deliverable depth uses the well formula `1 − 0.25·severity`, not the surface cutoff | `src/farmbench/engine/water-rights.ts#wellCapacityMm` (286-301); `#checkIrrigationFeasibility` (735-760); `#applyIrrigateCompletion` (1747-1758) | source-verified | **RS-01** |
| At severity 1 the catalog says the river is unavailable (0), while settlement still delivers 75% of 315 LPM | comparison of the two symbols above | source-verified arithmetic | **RS-01** |
| Drought severity is derived from the active event band | `#droughtSeverityForState` (310-319) | source-verified | confirmed |

## Trace

Active drought → `droughtSeverityForState` → `selectWaterSource`/status readout cut the river (0 at severity ≥ 0.475, and purchase is refused) → but an already-held right is checked and settled through `wellCapacityMm` with only the 25% well cut.

## Gaps

- **RS-01:** the surface cutoff is a selection/purchase gate, not a delivery gate.
