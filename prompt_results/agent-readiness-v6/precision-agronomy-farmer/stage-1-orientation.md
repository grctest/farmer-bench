# Stage 1 — Orientation

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_field_status`/`get_zone_detail` (`observability.ts`), `get_climate` (`advanced-systems.ts`), `get_advice` (`info-advice.ts`), `get_value_of_information` (`info-value.ts`), `get_observation` (`observe.ts`) — one registration each (source-verified) |
| Reachable | Pass | Read-only tools; no enabling prerequisites (source-verified) |
| Executed | Pass | Handlers read current state through `buildObservation`/`observationSnapshot` (source-verified) |
| Effective | Pass | `buildObservation` publishes opportunities/deadlines; `get_value_of_information` reports portfolio state (source-verified) |
| Observable/recoverable | Pass | `get_observation` is the status surface (source-verified) |
| Settled/durable | n/a | Read-only stage |
| Repeatable/economical | Pass | Reads derive fresh from state each call (source-verified) |

## Trace

`get_value_of_information` (`tools/registry/info-value.ts:85.5`) returns installed sensors, active subscriptions, latest scouting precision by field/focus, trial confidence and forecast calibration; its description explicitly says it is descriptive only. `buildObservation` (`engine/observe.ts:2280`) is called by the observation tool and aggregates 20+ alert sources including `imageryAlerts`, `apiaryAlerts` and `valueAddedAlerts` via `observe-views.ts`. No hidden-state leakage was found: sensors/subscriptions are published as active records, not as caller labels. No runtime probe was run.
