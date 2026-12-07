# Stage 1 - Orientation

Read-only surfaces that must expose pest pressure, crop stage, scouting
recency, resistance and precision before a treatment decision.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_field_status`, `get_scouting_history`, `get_observation`, `get_crop_guide` are registered tools (source-verified). |
| Reachable | pass | No phase lock on reads; opening-state fields carry crop stand and scouting history. |
| Executed | pass | Read handlers project persisted state; no mutation. |
| Effective | partial | Pressure, stage, infection and resistance are published, but resistance is a single peak scalar (see stage 4). |
| Observable/recoverable | pass | Alerts name the enabling tool (`spray_field`, `scout_field`). |
| Settled/durable | n/a | No settlement in a read stage. |
| Repeatable/economical | n/a | No cost. |

## Trace

- Public tool/action and schema: `get_field_status` (observability), `get_scouting_history` (`src/farmbench/tools/registry/info-economy.ts:756`), `get_observation` (observe tool entries).
- Registration/availability: provider-visible read entries, read domain.
- Handler: `src/farmbench/tools/registry/observability.ts#getFieldStatus`; `src/farmbench/engine/observe.ts#buildObservation` (`:2931`).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `field.cropStand.stage`, `field.scoutingHistory`, `field.cropStand.infectionPressure` published at `src/farmbench/tools/registry/observability.ts:648`.
- Observation/alert: `src/farmbench/engine/observe-views.ts:3428` spreads `pestObservationAlerts(state)` into the observation tail.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/pests.ts#pestObservationAlerts` (`:634`), `src/farmbench/engine/scouting.ts#summarizeScoutingHistory` (`:304`).
- Evidence class: source-verified.

## Notes

Scouting history is bounded to 12 records per field
(`src/farmbench/engine/scouting.ts#SCOUTING_HISTORY_LIMIT`, `:31`), so orientation
sees a recent window rather than the full season. That is durable by design but
means a stale recommendation older than 12 visits is not visible.
