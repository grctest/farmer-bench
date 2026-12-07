# Stage 1: Orientation

Whether the agent can see trafficability, growth stage, pending inputs, work-order resume conditions and the next enabling tool.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | `get_field_status`, `get_crop_guide`, `get_observation`, `get_action_capacity` in the field/animal tool group. |
| Reachable | Verified | Read-only. |
| Executed | Partial | Observation and capacity are derived from state (`engine/observe.ts#buildObservation`, `engine/scheduler/capacity.ts#capacityResourcesForState`). |
| Effective | Partial | Planting-window deadlines and resume conditions are published (`lat.md/scheduler.md:110-122`, `:63-72`). |
| Observable | Verified (doc) | Alerts name enabling tools; deadline observations keyed by field/crop. |
| Settled | N/A | Read-only. |
| Repeatable | Verified | Pure reads. |

## Trace

- Public tool/action: `get_field_status`, `get_crop_guide`, `get_observation`, `get_action_capacity`.
- Registration/availability: field/animal group.
- Handler: observation projection and capacity readout.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: field, weather, work-order state.
- Observation/alert: `plantingWindowDeadlines`, `outsideCatalogWindowWarning`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: committed-artifact + source-verified.

## Verdict

Partially functional. Discovery content is documented and derived from state; not re-probed at runtime.
