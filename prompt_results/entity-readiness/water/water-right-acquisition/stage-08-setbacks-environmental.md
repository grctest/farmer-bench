# Stage 8 - Setbacks and environmental gates

**Stage question:** Is `fieldWaterSetbackCheck` consumed at order time and settlement, and is `fieldWaterBudgetView` correctly labelled advisory or gating?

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
| Setback thresholds and 0.7 efficacy on breach | `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck` (1393-1421) | source-verified | confirmed |
| Distances are bounded and feature-derived | `#boundedFieldSetback` (1425-1434), `#fieldSetbackDistancesFromFeatures` (1436-1453), `#withFieldSetbacks` (1455-...) | source-verified | confirmed |
| Order gate warns on breach and escalates after repeated breaches | `src/farmbench/tools/registry/field-work-irrigation-gates.ts` (85-140) | source-verified | confirmed |
| Settlement applies the efficacy factor to delivered depth | `water-rights.ts#applyIrrigateCompletion` (`deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor`, 1816-1830) | source-verified | confirmed |
| `fieldWaterBudgetView` is read-only and has production callers | `#fieldWaterBudgetView` (2118-...); `src/farmbench/tools/registry/observability.ts` (637); `observe-alerts.ts#fieldDecisionProjection` | source-verified | **WRA-05** |
| `frostGuardActiveOn` has production callers | `water-operations.ts` (456); `tools/registry/water-operations.ts` (378) | source-verified | **WRA-05** |
| The community setback gate is exposed through a tool | `src/farmbench/engine/community.ts#waterSetbackGate` (742); `src/farmbench/tools/registry/community.ts` (1912) | source-verified | confirmed |

## Trace

Order → distances → setback check → warnings/breach → settlement applies 0.7 efficacy → repeat breach → neighbour complaint. Budget view projects rights and capacity into status and alerts.

## Gaps

- **WRA-05:** the prompt's "no production callers" note for the two advisory readers is refuted by source.
