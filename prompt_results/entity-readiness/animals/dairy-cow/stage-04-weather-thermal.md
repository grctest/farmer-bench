# Stage 4 - Weather and thermal: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Heat intake | `heatIntakeFactor` -> `heatFactorForHerd` -> `src/farmbench/engine/livestock-tick.ts` with airflow/density/water levers | source-verified |
| Heat -> milk | intake/heat feeds `productUnitsPerHead` through health/condition and the tick's yield inputs | source-verified |
| Recovery share | `SPECIES_HEAT_RECOVERY_SHARE.dairy_cow = 0.5` | source-verified |
| Conception heat | `thiConceptionPenalty` inside `gestationLossProbability` on the Night path (prompt note resolved) | source-verified |
| Observation | heat window and dairy alerts through `buildObservation`/`observe-alerts.ts` | source-verified |

## Findings

None new.
