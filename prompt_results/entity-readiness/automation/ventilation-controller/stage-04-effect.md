# Stage 4 - Effect on persisted state

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Handler | `applyAutomationEffect` case `ventilation_controller` -> `autoVentilation` (`src/farmbench/engine/automation-effects.ts`) | source-verified |
| Mutation | `healthPct = min(100, healthPct + 0.5)` for every non-range herd | source-verified |
| Temperature/density input | none - no weather, humidity, airflow or density argument is read | source-verified |
| Heat-intake effect | none - `heatIntakeFactor` is computed elsewhere and not changed by this branch | source-verified |
| Persistence | health is herd state read by welfare/mortality | source-verified |

## Findings

### VN-F01 - Ventilation is a flat health top-up, not a thermal mechanic (Medium)

The branch ignores temperature, humidity and stocking density and simply adds 0.5 health per night. The prompt's required behaviour - "a ventilation or water intervention changes persisted thermal state on the next tick" - is only partially met: health changes, but the thermal factor that drives intake and mortality does not. In a heatwave, the controller is no more effective than in mild weather.

- Fix: pass persisted airflow/density/temperature into `autoVentilation` and reduce the herd's heat-intake penalty (e.g. raise `airflowHours` in the same `heatFactorForHerd` input) rather than only adding health; keep the +0.5 as a cap.
- Positive regression: heatwave night with the controller -> higher effective airflow/lower thermal load than without it.
- Negative regression: no controller -> unchanged heat factor.
