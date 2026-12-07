# Stage 6: Weather coupling

Do field weather and downwind drift shift which cells receive the local spray, and does a hail day change the observed outcome?

Verdict: **Not functional for zone applications; partially functional in the grid tick.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `sprayDriftTransport` (`:601`), `cellDelta` drift mask (`weather-field.ts:265-287`). |
| Reachable | Zone path no | `applySprayToZones` only builds drift transport when `windMs` is supplied (`:827-835`), and `crop-zone-commit.ts:730-739` supplies none. |
| Executed | Grid only | `grid-tick.ts:686-706`, `:788`. |
| Effective | No | `sprayDeposit` raster is only written by the tick from its own prior value; no tool writes it. |
| Observable/recoverable | No | No drift readout to the agent. |
| Settled/durable | n/a | Drift has no settled effect. |
| Repeatable/economical | Yes | Seeded draws. |

## Per-stage trace

- Tool/schema: spray work order; grid weather.
- Registration/availability: `sprayDriftTransport`.
- Handler: `applySprayToZones`.
- Engine mutation: none from weather on the zone application.
- Scheduler/Night caller: `updateDirtyChunks`.
- Persisted state/invariants: `layers.sprayDeposit`.
- Observation/alert: none.
- Ledger/NAV: none.
- Source symbol: `spatial-nutrients-spray-health.ts#sprayDriftTransport`, `spatial/weather-field.ts#cellDelta`.
- Evidence class: source-verified.

Wind speed is available in the weather system but is not threaded into the zone spray. Hail only changes the grid physical-quality channel (`grid-tick.ts:795-797`), not the zone application. So a hail day cannot change the observed outcome of a half-field spray.
