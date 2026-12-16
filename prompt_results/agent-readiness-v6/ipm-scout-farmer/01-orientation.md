# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_field_status`, `get_scouting_history`, `get_observation` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - pressure, stage, resistance, sensor precision from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Scouting history combines paid visits and field walks | `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot`; `get_scouting_history` | SV |
| Pest read carries provisional disclosure | `src/farmbench/engine/observe-alerts.ts#pestProfileDisclosure`, `#PROVISIONAL_PEST_LABEL` | SV |
| Resistance read is persisted | `src/farmbench/engine/agronomy.ts#fieldMoaResistance` | SV |
| Last spray record is published | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` | SV |

## Trace

- Tools: read-only.
- Availability: none.
- Mutation: none.
- Night: agronomy resistance rebuild.
- Persisted state: scouting history (bounded), field chemical state.
- Observation: field decision projection.
- Ledger/NAV: none.
- Rejection: unknown field.

## Notes

History is bounded to 12 paid visits and sorted by code units.
