# Stage 5: Hail swath

Drive `hailSwathForDay`: is the seeded swath a contiguous band that actually reaches physical quality?

Verdict: **Functional (source-verified) for geometry into quality; observability limited.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `hailSwathForDay` (`weather-field.ts:129`). |
| Reachable | Yes | `grid-tick.ts:628` (and `standardCellWeatherFor:418`). |
| Executed | Yes | Each dirty field when hail is active. |
| Effective | Yes | `physicalQuality = (1 - 0.5*hailSwath01) * (1 - damage01)` (`grid-tick.ts:795-797`). |
| Observable/recoverable | Partial | Only as a lower `qDay` after Night. |
| Settled/durable | Yes | Physical channel into `qDay`. |
| Repeatable/economical | Yes | Seeded band, centre/half-width/peak from salts 40-43 (`weather-field.ts:140-174`). |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: exported helper.
- Handler: seeded centre and half-width, linear falloff from centre (`weather-field.ts:255-264`).
- Engine mutation: physical running channel (`grid-tick.ts:795-806`).
- Scheduler/Night caller: `updateDirtyChunks`.
- Persisted state/invariants: running physical, `qDay`.
- Observation/alert: none specific to hail.
- Ledger/NAV: through `qDay`.
- Source symbol: `spatial/weather-field.ts#hailSwathForDay`.
- Evidence class: source-verified.

The swath is a contiguous cross-field band (linear falloff by column fraction), and the hail event marks every chunk dirty (`grid-tick.ts:1209-1211`), so the band is evaluated across the field. It reaches physical quality. It is not separately observable to the agent.
