# Stage 3 - Ground truth

Goal: `scout_field`, `scout_field_visit`, `soil_test`; sampling conditions, turnaround, nitrate credit, composite/grid modes, management-zone creation, `buildManagementZones`, `variableRatePrescription`, `variable_rate_apply` - without presenting helpers as public tools.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `scout_field`, `soil_test` are registered field-work actions; `variable_rate_apply` is one `field_work` entry at order 16.6 | committed-artifact |
| Reachable | pass | costs cash and owner hours; `samplingMode: precision_grid` changes composites per acre | committed-artifact |
| Executed | pass | `createSoilTestRecord` persists a pending test; `soilTestResultAvailable` gates results on business days; `settleSoilTestNitrateCredits` applies the credit once on Night | committed-artifact |
| Effective | pass | `interpolateSoilTestIdw` builds a raster; `buildManagementZones` deterministically splits samples; `variableRatePrescription` writes per-zone rates | committed-artifact |
| Observable / recoverable | pass | precision-grid submission returns `prescriptionsPending` until the lab result is ready; caller `samplingConditions` ignored and state-derived | committed-artifact |
| Settled / durable | pass | nitrate credit stamped once; VRA keys deterministic per field/zone/product/day | committed-artifact |

## Trace

- Tools: `scout_field`, `scout_field_visit`, `soil_test`, `variable_rate_apply`.
- Owner symbols: `src/farmbench/engine/soil-test.ts#createSoilTestRecord`, `#soilTestResultAvailable`, `#addSoilTestBusinessDays`, `#interpolateSoilTestIdw`; `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones`, `#variableRatePrescription`; `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply`.
- Night caller: nitrate-credit settlement.
- Invariants: soil bounds, determined zone ids.
- Ledger/NAV: soil-test fee, fertilizer.

## Findings

None confirmed.
