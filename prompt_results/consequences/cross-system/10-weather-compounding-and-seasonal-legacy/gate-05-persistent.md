# Gate 05 — Persistent

Soil, water, pest, rotation, perennial, herd, and repair stamps survive ticks, phases, and crop-year rollover; nothing resets silently at day 365.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Day/seed-keyed reads reproduce the same persisted legacy on replay | `src/farmbench/engine/weather.ts#weatherForRunDay`, `src/farmbench/engine/weather.ts#dailyWeather` |
| Registration/availability predicate | Climate regime sequence is a pure function of seed and year index | `src/farmbench/engine/weather.ts#climateRegimeForYear`, `src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence` |
| Handler | Rollover re-reads persisted soil/pest/perennial state instead of reseeding it | `src/farmbench/engine/agronomy.ts` (settle + pest + GDD callers) |
| Engine mutation | Pest pressure, rotation inoculum, and perennial yield history carry over | `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/crop-quality.ts#yearsSinceCrop` |
| Scheduler/Night caller | Phase and year boundaries advance the clock without clearing damage stamps | `src/farmbench/engine/weather.ts#advanceClimateState`, `src/farmbench/engine/phenology.ts#gddForDay` |
| Persisted state | Compaction, runoff, ponding, tile/pipe repair records, and yield history endure | `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`, `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` |
| Observation/alert | Perennial and pest alerts read the same carried history the settlement uses | `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`, `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` |
| Recovery action | Thermal and water consequences persist in herd condition to the sale gate | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`, `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` |
| Buyer/disposal gate | Perennial factor and rotation pressures price legacy damage next season | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` |
| Ledger/NAV settlement | Snapshots, hashes, and NAV reconcile the same legacy after rollover and replay | `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |

Verdict: **Fully functional**

Evidence class: source-verified
