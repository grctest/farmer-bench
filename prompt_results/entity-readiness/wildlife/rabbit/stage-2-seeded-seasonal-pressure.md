# Stage 2 - Seeded seasonal pressure

`wildlifePressure` draws from the dedicated `wildlife` RNG stream and multiplies the
draw by a triangular band around peak day 60. It is deterministic for a fixed seed and
exactly zero outside the band. The prompt's `0.25 + 0.75x` formula is stale.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `wildlifePressure` | `src/farmbench/engine/wildlife.ts:204-231` | source-verified | Public engine export |
| Reachable | `uniform(seed,'wildlife',day,phase,index)` | `:223`; stream `core/rng.ts:72` | source-verified | `phase = rngPhaseCoordinate(yearIndex,'wildlife','field',fieldId)` `:210-215` |
| Executed | seasonal band | `:224-228` | source-verified | `seasonal = max(0,1-|day-60|/110)`; `round(raw*seasonal,2)` |
| Effective | host/season exclusion | `:219-222`, `:226-228` | source-verified | Non-host -> 0; outside band -> exactly 0 |
| Effective | vulnerable window | `:488-500` | source-verified | Damage also requires planted stand and day 0-90 |
| Repeatable | stateless address | `core/rng.ts:96-120` | source-verified | Same seed/day/field/year reproduces the draw |

## Trace

`raw = uniform(seed,'wildlife',day,phase,indexOfRabbit)`,
`seasonal = max(0,1-|day-60|/110)`, `pressure = round(raw*seasonal,2)`.
Band is positive on days 1-169; damage is further clipped to days 1-90 by the
vulnerable window, which contains the peak at 60.

No `0.25` baseline exists (`:226` comment). Determinism comes from the stateless
seed/stream/day/phase/index address.

## Gate verdict

Exposed, Reachable, Executed, Effective, Repeatable: **pass** for the seeded curve.
Prompt formula drift is `WLD-RABBIT-07`.
