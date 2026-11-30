# Gate 04 — Propagating

Damage reaches neighbouring fields, swath-exposed blocks, shared water and pumps, stored lots, herd cohorts, structures, and shared capacity via real callers; sub-field swath geometry is realism-gated.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Field weather resolves per field with drift and hail exposure inputs | `src/farmbench/engine/weather.ts#fieldWeather`, `src/farmbench/engine/weather.ts#driftDepositionFactor` |
| Registration/availability predicate | Spatial read tools expose zoned/grid state where the farm has zones | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |
| Handler | Hail swath resolves per day with shelter and distance falloff | `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`, `src/farmbench/engine/weather.ts#hailSwathIntensity` |
| Engine mutation | Swath damage settles per field; drift deposits on neighbouring profiles | `src/farmbench/engine/weather.ts#hailDamageForField`, `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` |
| Scheduler/Night caller | Grid tick fans cell weather out to zoned fields under `realism_v1` | `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` (live helper for the realism grid tick) |
| Persisted state | Per-field soil/water/pest stamps diverge between hit and spared neighbours | `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` |
| Observation/alert | Alerts name affected field ids; pest/projected views cover spread | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` |
| Recovery action | Shared crew/machine capacity and pump/water contention shape recovery order | `src/farmbench/engine/scheduler/index.ts` (uses `autoResumeDecision`), `src/farmbench/engine/water-rights.ts#winterisationStatus` |
| Buyer/disposal gate | Grade loss follows the damaged lot only; spared lots keep their grade | `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Shared NAV absorbs the union of per-entity losses exactly once | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Partially functional**

Evidence class: source-verified / MISSING — sub-field swath differentiation below field granularity outside `realism_v1`; standard ruleset resolves hail at field level.
