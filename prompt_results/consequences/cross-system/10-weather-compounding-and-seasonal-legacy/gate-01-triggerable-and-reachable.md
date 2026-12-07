# Gate 1 — Triggerable and reachable

**Verdict: pass.**

Seeded daily draws, compound campaign steps and Night passes reach each exposure through real callers.

| Field | Trace |
|---|---|
| Public tool/action and schema | `start_compound_disaster`-style campaign tool (`src/farmbench/tools/registry/events.ts`); work-order, irrigation and drainage tools |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | `src/farmbench/engine/weather.ts#dailyWeather`, `#weatherForRunDay`, `#hailDamageForField`; `src/farmbench/engine/events.ts` campaign application (line ~868); `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` |
| Scheduler/Night caller | agronomy tick, Night soil/drainage pass |
| Persisted state | field soil water/temperature, drainage pond/blowout, crop stand/quality, pest pressure, perennial block, burst stamp |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#pestForecastAlerts`, `#perennialPaybackAlerts` |
| Recovery action | drain, irrigate, repair tile, replant, winterise, cull, prune |
| Buyer/disposal gate | `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |
| Exact source symbol | `src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters` (called at `events.ts:868`) |
| Evidence class | source-verified |

Notes: `activeCompoundDisasters` and `compoundDisasterSchedule` have live callers in
`events.ts` and the events tool, so the campaigns are not helper-only.
