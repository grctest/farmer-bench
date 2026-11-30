# Stage 3 — Ground truth (scouting, soil test, zones, prescriptions)

**Verdict:** Fully functional as a mechanic. Precision-grid soil tests create management zones and prescriptions, and `variable_rate_apply` persists audited plans that ordinary fertilisation consumes.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Scouting tools | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`scout_field`, `scout_field_visit`) | source-verified | pass |
| Soil-test record/turnaround | `src/farmbench/engine/soil-test.ts#createSoilTestRecord`, `#soilTestResultAvailable`, `#addSoilTestBusinessDays` | source-verified | pass |
| Precision-grid interpolation | `soil-test.ts#interpolateSoilTestIdw` | source-verified | pass |
| Zone + prescription builders | `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones`, `#variableRatePrescription` | source-verified | pass |
| Public apply tool | `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply` (registered once via `observability.ts`) | source-verified | pass |

## Complete trace

- **Exposed:** `soil_test` and `variable_rate_apply` each have one exported definition; no placeholder/shadow found.
- **Reachable:** `soil_test` requires field/cash; `NO_MANAGEMENT_ZONES` names `soil_test` with `samplingMode:precision_grid`; engine helpers are **not** public tools.
- **Executed:** dispatcher routes soil test → `createSoilTestRecord`; result availability gated by business-day addition; VRA apply stores the audited plan.
- **Effective:** interpolated nitrate/grid values feed zone prescriptions with correct nutrient units and inventory draw; `fertilise_field` consumes the persisted plan rather than a caller label.
- **Observable/recoverable:** status tools expose pending tests/zones; missing-zone and pending-result codes are specific and non-destructive.
- **Settled/durable:** sampling/test costs post once; plan survives ticks; invariants bound zone/rate counts.
- **Repeatable/economical:** a second sampling cycle is supported; guard paths fail safely.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Historical stage analysis above is retained; no runtime probe was run.
