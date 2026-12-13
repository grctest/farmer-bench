# Stage 4 - Source selection under drought

**Stage question:** Is source selection deterministic for a seeded drought, and does the chosen source's drought state reach the irrigation decision?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (cutoff not applied at delivery - IEW-01) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Availability formulas per source type | `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` (70-90) | source-verified | confirmed |
| Deterministic filter/sort | `#selectWaterSource` (130-172) | source-verified | confirmed |
| Status publishes availability, capacity and recommendation | `src/farmbench/tools/registry/water.ts` (152-200) | source-verified | confirmed |
| Feasibility and settlement use `wellCapacityMm` (25% cut) regardless of source type | `src/farmbench/engine/water-rights.ts#wellCapacityMm` (286-301); `#checkIrrigationFeasibility` (735-760); `#applyIrrigateCompletion` (1747-1758) | source-verified | **IEW-01** |
| Surface right at severity 1: catalog 0, settlement 75% of flow | comparison of the two symbols | source-verified arithmetic | **IEW-01** |

## Trace

Drought event → severity → selection/status cut → held right feasibility/settlement (well cut only) → applied mm.

## Gaps

- **IEW-01:** the source-specific drought cut is advisory outside settlement.
