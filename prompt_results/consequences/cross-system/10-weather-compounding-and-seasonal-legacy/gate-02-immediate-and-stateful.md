# Gate 2 — Immediate and stateful

**Verdict: pass.**

The first effect of a hazard is a persisted field/soil/stand/herd mutation.

| Field | Trace |
|---|---|
| Public tool/action and schema | campaign tool; irrigation, drainage and work-order tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/soil.ts#updateSoilWithFlux` (waterMm, temperatureC, nutrient losses); `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (runoff, ponding, tile drainage, tile blowout); `src/farmbench/engine/weather.ts#hailDamageForField` |
| Scheduler/Night caller | agronomy tick writes field state; Night water pass |
| Persisted state | `field.soil.waterMm/temperatureC`, drainage `tileBlowout`/`pondDepthMm`, `burstUntilDay`, stand quality, pest pressure |
| Observation/alert | `TILE_BLOWOUT`, `BURST_PIPE`, `DRAINAGE_NIGHT`, pest/perennial alerts |
| Recovery action | `repair_tile` work order, burst repair tool, replant, drain |
| Buyer/disposal gate | grade consumers read the persisted stand/quality |
| Ledger/NAV settlement | drainage/repair charges post through `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` |
| Evidence class | source-verified |

Notes: `settleFieldWeatherAndSoil` settles heat/water first and runoff against the
already-degraded water fraction, so compounding is emergent from settlement
order rather than an invented multiplier.
