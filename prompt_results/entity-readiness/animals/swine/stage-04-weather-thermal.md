# Stage 4 - Weather and thermal: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Heat intake | `heatIntakeFactor` -> `heatFactorForHerd` -> `src/farmbench/engine/livestock-tick.ts`, using persisted airflow/density/water levers | source-verified |
| Recovery share | `SPECIES_HEAT_RECOVERY_SHARE.swine = 0.3` | source-verified |
| Welfare | heat penalty feeds `herdWelfare` and mortality inputs | source-verified |
| Observation | heat window published through `buildObservation`/`observe-alerts.ts` | source-verified |

## Findings

None new. Ventilation and water levers alter the computed factor rather than emitting a notice.
