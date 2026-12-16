# Stage 4 - Weather and thermal conditions: good and bad

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | weather is engine state; thermal reads reach `advanceHerdForTick` | source-verified | pass |
| Reachable | `src/farmbench/engine/weather.ts#weatherForStateRead` is the single regime-aware resolver | source-verified | pass |
| Executed | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` and `src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI` (80) define heat bands | source-verified | pass |
| Effective | Heat suppresses intake and raises mortality on the Night path | not re-probed | unproven |
| Observable | `src/farmbench/engine/observe-alerts.ts` herd decision projection publishes poultry photoperiod/molt state via `src/farmbench/engine/poultry.ts#poultryFlockObservation` | source-verified (symbol); content not re-probed | partial |
| Settled | Thermal stress reaches production/condition, not a separate posting | source-verified (shape) | partial |
| Repeatable | Seeded weather replays deterministically (`src/farmbench/core/rng.ts#uniform`) | source-verified | pass |

**Trace.** `dailyWeather` -> `weatherForStateRead` -> `thermalBandsForDay`/`heatIntakeFactor` -> `advanceHerdForTick` -> intake/mortality -> observation alerts. Interruption on critical alerts is bounded by `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`.

**Verdict.** Partial: thermal inputs are live state; the magnitude of the poultry heat effect was not re-probed.
