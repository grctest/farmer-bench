# Gate 4 — Propagating

**Verdict: pass.**

Damage reaches neighbouring fields, blocks, water/pumps, stored lots, herds and shared capacity through real callers.

| Field | Trace |
|---|---|
| Public tool/action and schema | campaign tool; irrigation, drainage, harvest tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/weather.ts#hailSwathIntensity` (seeded band: fields outside the swath stay undamaged), `#driftDepositionFactor`; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (tile drainage, ponding) |
| Scheduler/Night caller | agronomy tick per field |
| Persisted state | per-field soil/drainage/stand; shared pump/water state |
| Observation/alert | pest/disease alerts, drainage and burst notices |
| Recovery action | repair, drain, replant |
| Buyer/disposal gate | grade |
| Ledger/NAV settlement | per-field and shared repairs |
| Exact source symbol | `src/farmbench/engine/weather.ts#hailSwathIntensity`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` (consumed at `crop-quality.ts:672`) |
| Evidence class | source-verified |

Notes: hail is spatially selective (band geometry from field id), so a swath can hit
one field and spare a neighbour. Rotation pathogen/weed pressure is folded into
the yield-quality factor and also surfaced by the observability read tool.
