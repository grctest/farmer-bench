# Stage 5 - Field quality

Does the changed zone mean flow into the acres-weighted field rollup?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `gridQuality.fields[fieldId]` |
| Registration/availability | written at Night close |
| Handler | `closeNightChunks` -> `qDayRollup` |
| Engine mutation | `qualityFields[field.id] = {qDay, qDayByZone, ...}` |
| Scheduler/Night caller | `applyGridTickToState` Night branch (`grid-tick.ts:1135-1153`) |
| Persisted state/invariants | rides in `state.gridQuality`; validated on Night |
| Observation/alert | `fieldQDay`, `qDayByZone` in stats and tool |
| Ledger/NAV | consumed by `zoneCropValues` and harvest factors |
| Source symbol | `grid-tick.ts#closeNightChunks` (line 885), `spatial-nutrients-spray-health.ts#qDayRollup` (line 1198) |
| Evidence class | source-verified |

## Trace

`closeNightChunks` closes `qDay` per dirty cell, gathers `cellsByZone` as the closed `qDay` values, and calls `qDayRollup({ cellsByZone, zoneAcres })` (`grid-tick.ts:987-1005`). `qDayRollup` averages cells per zone and weights zone means by acres, returning `byZone` and `field` (`spatial-nutrients-spray-health.ts:1198-1222`). A cell quality change therefore moves the zone mean and the acres-weighted field mean.

Result: **functional**.
