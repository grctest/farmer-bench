# Stage 3 — Ground truth (scouting, soil test, zones, prescriptions)

**Verdict:** Fully functional as a mechanic. Precision-grid soil tests create management zones and prescriptions, and `variable_rate_apply` persists audited plans that ordinary fertilisation consumes.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Scouting public tools | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`scout_field` :395) | source-verified | pass |
| Soil test record / turnaround | `src/farmbench/engine/soil-test.ts#createSoilTestRecord:343`, `#soilTestResultAvailable:430`, `#addSoilTestBusinessDays:316` | source-verified | pass |
| Precision-grid interpolation | `soil-test.ts#interpolateSoilTestIdw:512` | source-verified | pass |
| Zone + prescription builders | `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones:74`, `#variableRatePrescription:216` | source-verified | pass |
| Public apply tool | `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply:18` (registered through `observability.ts:2603`) | source-verified | pass |
| Normal field work consumes plan | `field-work.ts#fieldWorkToolEntries` (`fertilise_field`) | source-verified | pass |

## Complete trace

- **Exposed:** `soil_test` (field-work.ts:653) and `variable_rate_apply` (one definition, exported via `observability.ts`) — no placeholder/shadow found.
- **Reachable:** `soil_test` requires a field and cash; `NO_MANAGEMENT_ZONES` names `soil_test` with `samplingMode: precision_grid`; VRA apply requires an existing audited plan. Engine helpers (`buildManagementZones`, `variableRatePrescription`) are **not** presented as public tools.
- **Executed:** dispatcher routes soil test → `createSoilTestRecord`; result availability is gated by `addSoilTestBusinessDays` and `soilTestResultAvailable`; VRA apply stores the plan through the handler.
- **Effective:** interpolated nitrate/grid values feed zone prescriptions with correct nutrient units and inventory draw; `fertilise_field` reads the persisted plan rather than a caller label.
- **Observable/recoverable:** status tools expose pending tests/zones; missing-zone and pending-result codes are specific and non-destructive.
- **Settled/durable:** sampling/test costs post once; persisted plan survives ticks; invariants cover bounded zone/rate counts.
- **Repeatable/economical:** a second sampling cycle is supported; guard paths fail safely.
- No open finding in this stage.
