# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: rotation, soil pH/nutrients/water, tillage policy, cover status and input prerequisites are visible before planting.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Field status | `get_field_status` (`src/farmbench/tools/registry/observability.ts`) includes rotation hints, soil, stand, stress chips, harvest readiness | source-verified |
| Soil report | `get_soil_report` (`observe.ts`) |
| Field budget | `get_field_budget` (`src/farmbench/tools/registry/field-work.ts`) -> `cropPlanBudget` (`src/farmbench/engine/crop-plan.ts`) |
| Crop guide | `get_crop_guide` (`observability.ts`) |
| Intercrop status | `get_intercrop_status` (`src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`) |
| Tillage policy | persisted `field.tillageSystem` read by `tillagePolicyFor` (`src/farmbench/engine/tillage-policy.ts`) |
| Rotation history | bounded `fieldHistory`/`zoneHistories` (`field-history.ts`) |

Read-only stage.

No findings at this stage.
