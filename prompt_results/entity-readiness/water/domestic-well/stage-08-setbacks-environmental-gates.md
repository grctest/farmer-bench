# Stage 8 - Setbacks and environmental gates

**Stage question:** Is `fieldWaterSetbackCheck` consumed where it matters, and is `fieldWaterBudgetView` correctly labelled advisory or gating?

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
| Setback check: well <30 m & >15 mm, water <10 m & >20 mm, house <15 m & >25 mm; efficacy 0.7 on breach | `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck` (1393-1421) | source-verified | confirmed |
| Setback distances are bounded and feature-derived | `#MAX_FIELD_SETBACK_M` (1423), `#boundedFieldSetback` (1425-1434), `#fieldSetbackDistancesFromFeatures` (1436-1453), `#withFieldSetbacks` (1455-...) | source-verified | confirmed |
| The order gate reads the setback check and warns/escalates | `src/farmbench/tools/registry/field-work-irrigation-gates.ts` (85-140) | source-verified | confirmed |
| `efficacyFactor` is consumed at settlement | `water-rights.ts#applyIrrigateCompletion` (deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor) | source-verified | confirmed |
| `fieldWaterBudgetView` is advisory and read-only, and it DOES have production callers | `water-rights.ts#fieldWaterBudgetView` (2118-...); `src/farmbench/tools/registry/observability.ts` (637); `observe-alerts.ts#fieldDecisionProjection` | source-verified | **DW-03** |
| `frostGuardActiveOn` has production callers | `water-rights.ts#frostGuardActiveOn`; `water-operations.ts` (456); `tools/registry/water-operations.ts` (378) | source-verified | **DW-03** |
| The community setback gate is exposed through a tool | `src/farmbench/engine/community.ts#waterSetbackGate` (742); `src/farmbench/tools/registry/community.ts` (1912) | source-verified | confirmed |

## Trace

Order creation → distances from field/parcel → `fieldWaterSetbackCheck` → warnings + breach flag → repeat breaches (4th) escalate to a neighbour complaint → no depth or cash change. Budget view is projected into field status and decision alerts.

## Gaps

- **DW-03:** the prompt's "no production callers" note for `fieldWaterBudgetView`/`frostGuardActiveOn` is refuted by source.
