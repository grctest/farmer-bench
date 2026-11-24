# Stage 2 — Planning (rotation planner, v4)

Crop plans, budgets and tillage still work on seed 1; numeric arg aliases remain a silent-zero trap.

**Works (F-11 FIXED).** `record_crop_plan`, `get_field_budget` and `set_tillage_system` mutate state through `src/farmbench/tools/registry/field-work.ts` and `src/farmbench/engine/crop-plan.ts#cropPlanBudget`; plant/harvest work orders settle and write history.

**Still broken (F-07).** The handler reads numeric inputs with `num('plannedAcres')` and friends (`src/farmbench/tools/registry/field-work.ts:1292`) — camelCase only. Snake_case keys silently yield zero with status OK and no warning. **Fix.** Use alias-aware numeric reads (`numAny(input, 'plannedAcres', 'planned_acres')`) and reject zero-acre/zero-yield plans. Crop plans also have no revision/supersedes path (F-08).
