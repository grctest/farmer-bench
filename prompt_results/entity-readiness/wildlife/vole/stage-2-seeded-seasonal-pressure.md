# Stage 2 - Seeded seasonal pressure

`wildlifePressure` draws from the dedicated `wildlife` RNG stream and multiplies the
draw by a triangular seasonal band around the species peak. It is deterministic for
a fixed seed and genuinely absent outside the band. The prompt's `0.25 + 0.75x`
baseline formula is stale.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `wildlifePressure` | `src/farmbench/engine/wildlife.ts:204-231` | source-verified | Public engine export, called by damage, scout, status and install paths |
| Reachable | `uniform(seed,'wildlife',day,phase,index)` | `:223` (stream in `core/rng.ts:72`) | source-verified | Uses the `wildlife` stream; `phase` is `rngPhaseCoordinate(yearIndex,'wildlife','field',fieldId)` `:210-215` |
| Executed | seasonal band | `:224-228` | source-verified | `seasonal = max(0, 1 - |day-peakDay|/spreadDays)`; `values[id] = round(raw*seasonal*100)/100` |
| Effective | host-crop and out-of-season exclusion | `:219-222`, `:226-228` | source-verified | Non-host crop -> 0; outside band -> exactly 0 (no baseline) |
| Repeatable | stateless address | `core/rng.ts:96-104`, `rngPhaseCoordinate` `:107-120` | source-verified | Same seed/day/field/year reproduces the same draw |

## Trace

For `vole` on a host crop: `raw = uniform(seed,'wildlife',day,phase,indexOfVole)`,
`seasonal = max(0, 1 - |day-30|/120)`, `pressure = round(raw*seasonal, 2)`.

Consequence (source-derived arithmetic): the band is positive only while
`|day-30| < 120`, i.e. days 1-149. From day 150 to 365 the pressure is exactly zero
even though `vulnerableToDay` is 365. That is discussed in
`findings-and-fixes.md#WLD-VOLE-08`.

No `0.25` baseline exists in current source (`:226` comment explicitly rejects one).
This is reproducible for a fixed seed because the RNG is stateless and addressed by
seed/stream/day/phase/index.

## Gate verdict

Exposed, Reachable, Executed, Effective, Repeatable: **pass** for the seeded curve
itself. The prompt's formula is a stale premise (`WLD-VOLE-07`), not a source defect.
