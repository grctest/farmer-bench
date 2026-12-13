# Stage 10: Observation and alerts

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Surface | Discloses | file:line | Evidence |
|---|---|---|---|
| `get_drainage_status` | installed, blowout, condition %, effective mm/day, service factor, outlet control/blocked, retention %, waterway %, storm blowout probability, next enabling tool | `src/farmbench/tools/registry/infrastructure.ts:915-990` | source-verified |
| `get_water_status` | rights, remaining litres, drought cut, per-field burst/winterisation | `src/farmbench/tools/registry/water.ts:150-300` | source-verified |
| `irrigationWindowAdvice` | stage weight and peak window | `src/farmbench/engine/water-rights.ts:877-900` | source-verified |
| `fieldWaterBudgetView` | budget, drought-adjusted capacity, winterisation, priority | `water-rights.ts:2118-2194`; caller `observability.ts:637` | source-verified |
| `buildObservation` drainage/runoff | runoff stamps, service derates, alerts | `src/farmbench/engine/observe-views.ts:4418`; `observe-alerts.ts:1084-1230` | source-verified |
| Winterisation alert | "not winterised past day 280" | `observe-alerts.ts:1190-1210` | source-verified |

**TD-02 (Medium):** the winterisation alert and the observation `dueCount`
(`observe-views.ts:2337-2353`) do not require `hasIrrigationSystem`, so every
dryland field emits a high-severity burst warning from day 281 and the named
tool rejects with `NO_IRRIGATION_SYSTEM`. `get_winterisation_status` does
filter correctly (`infrastructure.ts:578-590`). Fix: filter by
`hasIrrigationSystem` before `winterisationStatus` in both places.

Hidden-by-design inputs remain the exact soil moisture behind the sensor advice.
Stage verdict: **partially functional** (drainage readouts complete; one false
hazard alert).
