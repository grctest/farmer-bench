# Stage 4 - Tending

Goal: scouting, pest/disease pressure, label/REI gates, weather windows, water ops, tillage, cover crops/rotation, amendments - each accepted operation changes soil/crop state, and blocked work stays recoverable.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `scout_field`, `soil_test`, `manage_water_ops`, `set_tillage_system`, `terminate_crop`, `plant_intercrop`, `apply_soil_amendment`, spray tools | committed-artifact |
| Reachable | pass | scouting/soil-test are direct actions with cash/owner-time costs; soil-test results appear after 1-3 business days | committed-artifact |
| Executed | pass | `applyFieldOperationCompletion` settles tillage residue, cover termination and pH drift; `variableRateApply` persists audited plans | committed-artifact |
| Effective | pass | label gates (`checkApplicationLabel`), resistance stamps, pest profile settlement read persisted state | committed-artifact |
| Observable / recoverable | pass | `WORK_WINDOW_CLOSED` carries reason codes and an enabling tool; refusal codes are specific | committed-artifact |
| Settled / durable | pass | order-keyed postings cannot double-charge on replay | committed-artifact |

## Trace

- Tools: `scout_field`, `soil_test`, `manage_water_ops`, `set_tillage_system`, `terminate_crop`, `plant_intercrop`, `apply_soil_amendment`, `spray_field`.
- Owner symbols: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`; `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply`.
- Night caller: agronomy system.
- Invariants: soil pool non-negative, resistance 0..1 (`assertFieldChemicalState`).
- Ledger/NAV: crop protection, fertilizer, water energy.

## Findings

None confirmed. Soil-test latency and methods (`soilTestResultAvailable`, `addSoilTestBusinessDays`) are live per lat.md precision-agronomy#Soil testing.
