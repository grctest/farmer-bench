# Stage 1 - Orientation

Visibility of seedbank, carryover, spray history, resistance, crop stage and
scouting precision before another pass.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_field_status`, `scout_field`, `scout_field_visit focus=weed`, `get_scouting_history`. |
| Reachable | pass | Read-only; no phase lock. |
| Executed | pass | Handlers project persisted weed state. |
| Effective | pass | Seedbank, stage, carryover, resistance and a projection are published (`src/farmbench/tools/registry/observability.ts:441-454`). |
| Observable/recoverable | pass | Carryover alert names `get_crop_guide` (`src/farmbench/engine/observe-alerts.ts:2170`). |
| Settled/durable | n/a | Read stage. |
| Repeatable/economical | n/a | No cost. |

## Trace

- Public tool/action and schema: `get_field_status`, `scout_field`, `scout_field_visit focus=weed`, `get_scouting_history`.
- Registration/availability: provider-visible reads.
- Handler: `src/farmbench/tools/registry/observability.ts#getFieldStatus`; scouting in `src/farmbench/engine/scouting.ts`.
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `field.weedSeedbank`, `field.herbicideCarryover`, scouting history.
- Observation/alert: weed block (`observability.ts:441`), carryover notice (`observe-alerts.ts:2170`).
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry/observability.ts#getFieldStatus`; `src/farmbench/engine/scouting.ts#scoutingTruth` (`:57`).
- Evidence class: source-verified.

## Notes

`scout_field_visit focus=weed` reports `weedPressure` and `weedSeedbank`
(`src/farmbench/engine/scouting.ts:87-91`), so the agent sees both the live
pressure and the bank. Resistance is the single peak scalar (see stage 3).
