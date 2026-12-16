# Stage 5 - Tillage and rotation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `set_tillage_system`, `start_work_order operation=till`, `plant_field` registered |
| Reachable | Pass |
| Executed | Pass (source) - policy applied on till passes |
| Effective | Pass (source) - residue/erosion/compaction effects and rotation history |
| Observable/recoverable | Pass - `tillageConflictReason` |
| Settled/durable | Pass (source) - history bounded to four seasons |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Tillage policies publish multipliers | `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` | SV |
| Forbidden operations are declared and explained | `#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageSystemForbids`, `#tillageConflictReason` | SV |
| Settlement scales fuel/wear and retains residue | `#tillagePolicySettlement`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | SV |
| Rotation acceptance applies interval + consecutive penalties | `src/farmbench/engine/field-history.ts#rotationAcceptance` | SV |
| Planting rotation quality is folded into fitness | `#plantingRotationQuality` | SV |
| Weed pressure from rotation reaches quality | `src/farmbench/engine/crop-quality.ts#rotationWeedPressure`, `#refinedRotationQualityFactor` | SV |

## Trace

- Tool: set policy, till order, plant.
- Availability: M/A/E.
- Handler mutation: residue, compaction, field history.
- Night: per-tick residue/compaction settlement.
- Persisted state: `fieldHistory` four seasons.
- Observation: conflict reason.
- Ledger/NAV: fuel/wear.
- Rejection/recovery: no-till field refuses a till order.

## Notes

Rotation never refuses a planting; it prices the choice.
