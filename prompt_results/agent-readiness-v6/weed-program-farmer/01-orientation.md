# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_field_status`, `scout_field`, `get_scouting_history` registered |
| Reachable | Pass - `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - seedbank, carryover, resistance, stage visible |
| Observable/recoverable | Pass - weed ladder advice and alerts |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Seedbank/resistance/carryover alerts are published | `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`; `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank` | SV |
| Scouting publishes cost-ordered advice without charging a weed tool | `src/farmbench/engine/application-constraints.ts#weedLadderCostOrdering`; `src/farmbench/tools/registry/field-work.ts` (`scout_field`) | SV |
| Visible resistance is disclosed | `src/farmbench/engine/application-constraints.ts#scoutingVisibleResistance` | SV |
| Field history is bounded to four seasons | `src/farmbench/engine/field-history.ts#rotationAcceptance` | SV |

## Trace

- Tools: read-only plus `scout_field` (`*`).
- Availability: none.
- Mutation: scouting history only.
- Night: agronomy seedbank tick.
- Persisted state: field chemical state bounded 0..1.
- Observation: weed alerts and advice.
- Ledger/NAV: scouting fee/hours.
- Rejection: unknown field.

## Notes

The orientation surface is the same one the spray gate uses.
